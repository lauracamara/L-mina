import { spawn } from 'node:child_process'
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { rehearseDiagnostic } from './staging-diagnostic.mjs'

const origin = 'http://127.0.0.1:4179'
const roles = {
  student: 'estudante@lumina.example',
  admin: 'admin@lumina.example',
}
const pages = ['painel', 'biblioteca', 'questoes', 'cronograma', 'progresso', 'erros', 'trilhas', 'simulados', 'diagnostico', 'redacao', 'editais', 'perfil']
let phase = 'configuração'

async function until(check, label, ms = 12000) {
  const expires = Date.now() + ms
  while (Date.now() < expires) {
    try { if (await check()) return } catch { /* navigation can replace the execution context */ }
    await pause(120)
  }
  throw new Error(label)
}

async function cdp(endpoint) {
  const socket = new WebSocket(endpoint)
  const queue = new Map()
  let sequence = 0
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('CDP indisponível')), 8000)
    socket.addEventListener('open', () => { clearTimeout(timer); resolve() }, { once: true })
    socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('CDP indisponível')) }, { once: true })
  })
  socket.addEventListener('message', event => {
    const data = JSON.parse(event.data)
    const pending = queue.get(data.id)
    if (!pending) return
    queue.delete(data.id)
    clearTimeout(pending.timer)
    if (data.error) pending.reject(new Error('Comando do navegador recusado'))
    else pending.resolve(data.result)
  })
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++sequence
    const timer = setTimeout(() => { queue.delete(id); reject(new Error('Tempo limite do navegador')) }, 8000)
    queue.set(id, { resolve, reject, timer })
    socket.send(JSON.stringify({ id, method, params, sessionId }))
  })
  return { send, close: () => socket.close() }
}

async function tab(browser) {
  const { browserContextId } = await browser.send('Target.createBrowserContext')
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId })
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true })
  const send = (method, params) => browser.send(method, params, sessionId)
  const evaluate = async (fn, ...params) => {
    const response = await send('Runtime.evaluate', {
      expression: `(${fn.toString()})(...${JSON.stringify(params)})`,
      returnByValue: true,
    })
    if (response.exceptionDetails) throw new Error('Ação no navegador interrompida')
    return response.result.value
  }
  const navigate = async (path, selector) => {
    await send('Page.navigate', { url: origin + path })
    await until(() => evaluate((route, sel, expected) =>
      location.origin === expected && location.pathname === route && Boolean(document.querySelector(sel)) &&
      !Array.from(document.querySelectorAll('[role=status]')).some(item => item.textContent.trim() === 'Carregando…'),
    path, selector, origin), 'Página não estabilizou')
  }
  const fill = (selector, text) => evaluate((sel, value, expected) => {
    if (location.origin !== expected) throw new Error()
    const el = document.querySelector(sel)
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, selector, text, origin)
  const click = selector => evaluate(sel => document.querySelector(sel).click(), selector)
  const viewport = (width, height = 900) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  return { navigate, evaluate, fill, click, viewport, send, close: () => browser.send('Target.disposeBrowserContext', { browserContextId }) }
}

async function login(page, label, password) {
  phase = `login visual ${label}`
  await page.navigate('/entrar', 'form input[name=password]')
  await page.fill('input[name=email]', roles[label])
  await page.fill('input[name=password]', password)
  await page.click('form button')
  await until(() => page.evaluate(role => {
    if (!location.pathname.startsWith('/app') || !document.querySelector('.ln-sidebar nav')) return false
    return Boolean(document.querySelector('nav a[href="/app/administracao"]')) === (role === 'admin')
      && !document.querySelector('.ln-onboarding h1')?.textContent.includes('primeiro ciclo')
  }, label), 'Sessão ou papel não disponível')
}

async function inspect(page, label, images) {
  let count = 0
  const routes = label === 'admin' ? [...pages, 'administracao'] : pages
  for (const route of routes) {
    phase = `interface ${label}/${route}`
    await page.navigate((label === 'demo' ? '/demo/' : '/app/') + route, 'main h1')
    for (const theme of ['light', 'dark']) {
      if (await page.evaluate(() => document.querySelector('.ln-shell').dataset.theme) !== theme) {
        await page.click('.ln-topbar button[aria-pressed]')
      }
      await until(() => page.evaluate(theme => document.querySelector('.ln-shell')?.dataset.theme === theme, theme), 'Tema não foi alternado')
      for (const width of label === 'demo' ? [320] : [1440, 768, 320]) {
        await page.viewport(width)
        const layout = await page.evaluate(() => ({
          width: document.documentElement.clientWidth,
          rendered: document.documentElement.scrollWidth,
          heading: document.querySelectorAll('main h1').length,
          errors: document.querySelectorAll('main [role=alert]').length,
        }))
        if (layout.rendered > layout.width + 1 || layout.heading !== 1 || layout.errors) {
          throw new Error(`Tela inválida em ${width}px (extravasamento ${layout.rendered - layout.width}px, alertas ${layout.errors})`)
        }
        count++
        if (images && (route === 'painel' || route === 'administracao') && (width === 1440 || width === 320)) {
          const capture = await page.send('Page.captureScreenshot', { format: 'png' })
          await writeFile(join(images, `${label}-${route}-${theme}-${width}.png`), Buffer.from(capture.data, 'base64'))
        }
      }
    }
  }
  if (label === 'student') {
    phase = 'rota administrativa com estudante'
    await page.navigate('/app/administracao', 'main h1')
    await until(() => page.evaluate(() => document.querySelector('main .ln-empty h2')?.textContent === 'Área restrita'),
      'A restrição administrativa não apareceu')
  }
  return count
}

async function writing(page) {
  phase = 'salvar redação de teste'
  await page.navigate('/app/redacao', 'input[name=title]')
  const title = 'Validação visual Lúmina ' + new Date().toISOString()
  const text = 'Um clube fictício de leitura ampliaria o acesso a livros por meio de encontros e empréstimos.'
  await page.fill('input[name=title]', title)
  await page.click('.ln-editor form button')
  await until(() => page.evaluate(() => Boolean(document.querySelector('.ln-writing textarea'))), 'Editor não abriu')
  await page.fill('.ln-writing textarea', text)
  await page.click('.ln-writing form button')
  await until(() => page.evaluate(() => Boolean(document.querySelector('.ln-writing select option:nth-child(2)'))), 'Versão não apareceu')
  phase = 'confirmar redação após recarregar'
  await page.navigate('/app/redacao', 'input[name=title]')
  const selected = await page.evaluate(name => {
    const button = [...document.querySelectorAll('.ln-editor button')].find(item => item.textContent === name)
    button?.click()
    return Boolean(button)
  }, title)
  if (!selected) throw new Error('Registro não encontrado após recarregar')
  await until(() => page.evaluate(expected => document.querySelector('.ln-writing textarea')?.value === expected, text), 'Texto gravado não apareceu')
}

async function main() {
  let stdin = ''
  const local = process.argv[2] === '--local-320'
  if (!local) {
    process.stdin.setEncoding('utf8')
    for await (const chunk of process.stdin) {
      stdin += chunk
      if (stdin.length > 4096) throw new Error('Entrada inválida')
    }
  }
  const input = local ? {} : JSON.parse(stdin.replace(/^\uFEFF/, ''))
  stdin = ''
  const diagnosis = input.confirm === 'DIAGNOSTICO fnoiajqlydqqdxjesnzq'
  if (!local && ((!diagnosis && input.confirm !== 'VALIDAR VISUAL fnoiajqlydqqdxjesnzq') || !input.student || !input.admin)) {
    throw new Error('Confirmação ou contas ausentes')
  }
  const parent = await realpath(tmpdir())
  const profile = await mkdtemp(join(parent, 'lumina-visual-'))
  const evidenceRoot = join(process.env.LOCALAPPDATA, 'Lumina', 'Staging', 'recuperacao-20261206T181652381Z')
  const images = join(evidenceRoot, 'visual-' + new Date().toISOString().replace(/[:.]/g, '-'))
  const browserPath = join(process.env['ProgramFiles(x86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe')
  phase = 'inicialização do Edge'
  const edge = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1' + (local ? '' : ', EXCLUDE fnoiajqlydqqdxjesnzq.supabase.co'),
    'about:blank',
  ], { windowsHide: true, stdio: 'ignore' })
  edge.on('error', () => { /* covered by bounded startup */ })
  let browser
  try {
    let devTools
    await until(async () => Boolean(devTools = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).trim().split(/\r?\n/)), 'Edge não iniciou')
    if (!/^\d+$/.test(devTools[0]) || !devTools[1]?.startsWith('/devtools/browser/')) throw new Error('Endpoint local inválido')
    browser = await cdp(`ws://127.0.0.1:${devTools[0]}${devTools[1]}`)
    if (local || diagnosis) {
      const page = await tab(browser)
      try {
        if (local) {
          console.log(`OK: ${await inspect(page, 'demo')} verificações a 320 px nos dois temas.`)
          await page.navigate('/demo/diagnostico', 'main .ln-question input[name=answer]')
          await solveDiagnostic(page, null, async () => {}, 'demo')
          await openNextStep(page, 'Abrir trilhas', '/demo/trilhas')
          await solveDiagnostic(page, null, async () => {}, 'demo')
          await openNextStep(page, 'Abrir cronograma', '/demo/cronograma')
          console.log('OK: conclusão e próximos passos do diagnóstico demonstrativo.')
        } else {
          await login(page, 'student', input.student)
          await page.navigate('/app/diagnostico', 'main h1')
          if (!(await page.evaluate(() => document.querySelector('select[aria-label="Modalidade de estudo"]')?.value === 'enem'))) {
            throw new Error('Modalidade ENEM indisponível')
          }
          await rehearseDiagnostic(input, { solve: (prompt, receipt) => solveDiagnostic(page, prompt, receipt, 'app') }, value => { phase = value })
        }
      } finally { await page.close() }
      return
    }
    await mkdir(images)
    phase = 'rota de recuperação sem sessão'
    const anonymous = await tab(browser)
    try {
      await anonymous.navigate('/recuperar', 'input[name=email]')
      await anonymous.navigate('/nova-senha', '.ln-auth-panel [role=alert]')
      if (await anonymous.evaluate(() => Boolean(document.querySelector('input[name=password]')))) {
        throw new Error('Recuperação sem sessão abriu formulário')
      }
    } finally { await anonymous.close() }
    let layouts = 0
    for (const label of ['student', 'admin']) {
      const page = await tab(browser)
      try {
        await page.viewport(1440)
        const password = input[label]
        delete input[label]
        await login(page, label, password)
        if (label === 'student' && input.write === true) await writing(page)
        layouts += await inspect(page, label, images)
        console.log(`OK: interface conectada ${label}`)
      } finally { await page.close() }
    }
    await writeFile(join(images, 'resultado.txt'), `Staging fnoiajqlydqqdxjesnzq; ${layouts} layouts; redação ${input.write ? 'gravada e relida' : 'somente navegação'}.`)
    console.log(`OK: ${layouts} layouts e evidências em ${images}`)
  } finally {
    if (browser) { await browser.send('Browser.close').catch(() => {}); browser.close() }
    if (edge.exitCode === null) edge.kill()
    const resolved = await realpath(profile).catch(() => '')
    if (dirname(resolved) === parent && basename(resolved).startsWith('lumina-visual-')) {
      await rm(resolved, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 })
    }
  }
}

async function solveDiagnostic(page, prompt, receipt, area) {
  const route = `/${area}/diagnostico`
  await page.navigate(route, 'main .ln-question input[name=answer]')
  if (prompt && !(await page.evaluate(expected => document.querySelector('main .ln-question h2')?.textContent === expected, prompt))) {
    throw new Error('Questão esperada não apareceu')
  }
  await page.click('main .ln-question input[name=answer]')
  await until(() => page.evaluate(() => document.querySelector('main .ln-question form button')?.disabled === false), 'Alternativa não registrada na interface')
  await page.click('main .ln-question form button')
  await until(() => page.evaluate(() => document.querySelector('main .ln-question h2')?.textContent === 'Respostas registradas'), 'Registro não confirmado')
  await receipt()
  await page.click('main .ln-question button')
  const checkStatus = () => page.evaluate((currentArea, questionPrompt) => {
    const status = document.querySelector('main [role=status]')?.textContent ?? ''
    const steps = [...document.querySelectorAll('main .ln-actions button')].map(button => button.textContent)
    const text = document.querySelector('main').textContent
    return status.includes(currentArea === 'demo' ? 'Demonstração concluída' : 'Diagnóstico concluído') &&
      steps.includes('Abrir trilhas') && steps.includes('Abrir cronograma') &&
      !document.querySelector('main .ln-question') && !/gabarito|pontuação/.test(text) &&
      (!questionPrompt || !text.includes(questionPrompt))
  }, area, prompt)
  await until(checkStatus, 'Status ou próximos passos indisponíveis')
  if (area === 'app') {
    await page.navigate(route, 'main .ln-success')
    await until(checkStatus, 'Status persistido indisponível')
    await openNextStep(page, 'Abrir trilhas', '/app/trilhas')
    await page.navigate(route, 'main .ln-success')
    await openNextStep(page, 'Abrir cronograma', '/app/cronograma')
  }
}

async function openNextStep(page, label, destination) {
  await page.evaluate(text => [...document.querySelectorAll('main .ln-actions button')]
    .find(button => button.textContent === text).click(), label)
  await until(() => page.evaluate(path => location.pathname === path && Boolean(document.querySelector('main h1')), destination),
    'O próximo passo não abriu o módulo esperado')
}

main().catch(error => {
  const message = error instanceof Error && /^(?:Tela inválida|Página não estabilizou|Sessão ou papel não disponível)/.test(error.message)
    ? ` (${error.message})` : ''
  console.error(`Validação visual interrompida em ${phase}${message}.`)
  process.exitCode = 1
})
