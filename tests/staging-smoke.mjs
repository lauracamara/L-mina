import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

const host = 'https://fnoiajqlydqqdxjesnzq.supabase.co'
const identities = {
  admin: { email: 'admin@lumina.example', id: 'e791d449-5293-40df-8363-293e615a4e1b', name: 'Administração fictícia Lúmina' },
  student: { email: 'estudante@lumina.example', id: '939502c0-b8b6-441a-b4dd-b6c3873dcbef', name: 'Estudante fictício Lúmina' },
}
const marker = `Lúmina smoke ${randomUUID().slice(0, 8)}`
let phase = 'configuração'

function requireValue(condition) {
  if (!condition) throw new Error('assertion')
}

function environment(text) {
  return Object.fromEntries(text.split(/\r?\n/).flatMap(line => {
    const match = line.match(/^\s*(VITE_STAGING_[A-Z_]+)\s*=\s*(.*?)\s*$/)
    return match ? [[match[1], match[2].replace(/^(['"])(.*)\1$/, '$2')]] : []
  }))
}

async function stdin() {
  let text = ''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) {
    text += chunk
    requireValue(text.length <= 4096)
  }
  return JSON.parse(text.replace(/^\uFEFF/, ''))
}

function client(key) {
  return async (path, { method = 'GET', token, payload, statuses = [200], prefer = 'return=representation' } = {}) => {
    requireValue(/^\/(auth|rest)\/v1\//.test(path) && !path.includes('..'))
    const response = await fetch(host + path, {
      method, redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { apikey: key, 'Content-Type': 'application/json', Prefer: prefer,
        ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    })
    if (!statuses.includes(response.status)) {
      const error = new Error('http')
      error.status = response.status
      throw error
    }
    const body = await response.text()
    return body ? JSON.parse(body) : null
  }
}

async function login(request, label, identity, password) {
  phase = `login ${label}`
  const result = await request('/auth/v1/token?grant_type=password', {
    method: 'POST', payload: { email: identity.email, password },
  })
  requireValue(result.user.id === identity.id && result.access_token && result.refresh_token)
  const user = await request('/auth/v1/user', { token: result.access_token })
  requireValue(user.id === identity.id)
  return result
}

async function main() {
  const env = environment(await readFile('.env.staging.local', 'utf8'))
  requireValue(env.VITE_STAGING_URL === host && env.VITE_STAGING_READY === 'true' &&
    /^sb_publishable_[\w-]+$/.test(env.VITE_STAGING_PUBLISHABLE_KEY ?? ''))
  const credentials = await stdin()
  requireValue(credentials.confirm === 'VALIDAR fnoiajqlydqqdxjesnzq' && credentials.admin && credentials.student)
  const request = client(env.VITE_STAGING_PUBLISHABLE_KEY)
  const admin = await login(request, 'administrador', identities.admin, credentials.admin)
  const student = await login(request, 'estudante', identities.student, credentials.student)
  delete credentials.admin; delete credentials.student
  const a = admin.access_token
  let b = student.access_token
  console.log('OK: login e identidade das duas contas')

  const rest = (table, query, options) => request(`/rest/v1/${table}${query ? '?' + new URLSearchParams(query) : ''}`, options)
  const rpc = (name, token, payload, statuses = [200]) => rest(`rpc/${name}`, null, { method: 'POST', token, payload, statuses })
  const insert = async (table, token, payload) => {
    const rows = await rest(table, { select: 'id' }, { method: 'POST', token, payload, statuses: [201] })
    requireValue(rows?.length === 1 && rows[0].id)
    return rows[0].id
  }
  const audit = { p_kind: 'content', p_item_id: '00000000-0000-0000-0000-000000000000' }
  phase = 'separação administrativa'
  requireValue(Array.isArray(await rpc('get_catalog_audit', a, audit)))
  await rpc('get_catalog_audit', b, audit, [403])

  phase = 'onboarding, perfil e preferências'
  for (const [token, identity] of [[a, identities.admin], [b, identities.student]]) {
    const rows = await rest('profiles', { id: `eq.${identity.id}`, select: 'id,display_name' }, { token })
    if (rows.length === 0) await insert('profiles', token, { id: identity.id, display_name: identity.name })
    const updated = await rest('profiles', { id: `eq.${identity.id}`, select: 'id,display_name' },
      { token, method: 'PATCH', payload: { display_name: identity.name } })
    requireValue(updated.length === 1 && updated[0].display_name === identity.name)
  }
  const routine = { mode: 'enem', goal: 'Revisar questões fictícias', minutes: 25, days: 3 }
  await request('/auth/v1/user', { method: 'PUT', token: b, payload: { data: { lumina_routine: routine } } })
  const refreshed = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', payload: { refresh_token: student.refresh_token } })
  b = refreshed.access_token
  const studentProfile = await request('/auth/v1/user', { token: b })
  requireValue(studentProfile.id === identities.student.id && studentProfile.user_metadata.lumina_routine.goal === routine.goal)
  requireValue((await rest('profiles', { id: `eq.${identities.admin.id}`, select: 'id' }, { token: b })).length === 0)
  console.log('OK: criação e edição do perfil, renovação de sessão, preferências e isolamento')

  phase = 'catálogo, exercício e simulado'
  const contents = await rest('contents', { status: 'eq.published', slug: 'eq.demo-porcentagem', select: 'id,topic_id' }, { token: b })
  requireValue(contents.length === 1)
  const topic = contents[0].topic_id
  const [questions, topics] = await Promise.all([
    rest('questions', { topic_id: `eq.${topic}`, purpose: 'eq.practice', status: 'eq.published', study_mode: 'eq.enem', select: 'id', limit: '1' }, { token: b }),
    rest('topics', { id: `eq.${topic}`, select: 'subject_id' }, { token: b }),
  ])
  requireValue(questions.length === 1 && topics.length === 1)
  const question = questions[0].id
  const keyQuery = { question_id: `eq.${question}`, select: 'correct_option_id' }
  const keys = await rest('question_answer_keys', keyQuery, { token: a })
  requireValue(keys.length === 1 && (await rest('question_answer_keys', keyQuery, { token: b })).length === 0)
  const choice = keys[0].correct_option_id
  const answer = await rpc('submit_question_answer', b, { p_question_id: question, p_selected_option_id: choice })
  requireValue(answer[0]?.is_correct === true)
  const attemptId = answer[0].attempt_id
  requireValue((await rest('question_attempts', { id: `eq.${attemptId}`, select: 'id' }, { token: b })).length === 1)
  requireValue((await rest('question_attempts', { id: `eq.${attemptId}`, select: 'id' }, { token: a })).length === 0)
  const setId = randomUUID()
  const set = { p_id: setId, p_study_mode: 'enem', p_answers: [{ question_id: question, option_id: choice }] }
  requireValue((await rpc('complete_practice_set', b, set))[0]?.correct_count === 1)
  requireValue((await rest('practice_sets', { id: `eq.${setId}`, select: 'id' }, { token: b })).length === 1)
  requireValue((await rest('practice_sets', { id: `eq.${setId}`, select: 'id' }, { token: a })).length === 0)
  console.log('OK: catálogo publicado, gabarito restrito, prática e histórico de simulado')

  phase = 'trilha, cronograma e sessão'
  const owner = identities.student.id
  const path = await insert('learning_paths', b, { student_id: owner, study_mode: 'enem', title: marker })
  const item = await insert('learning_path_items', b, { path_id: path, student_id: owner, topic_id: topic, content_id: contents[0].id, position: 1 })
  const plan = await insert('study_plans', b, { student_id: owner, study_mode: 'enem', title: marker, start_date: new Date().toISOString().slice(0, 10) })
  const task = await insert('study_plan_items', b, { plan_id: plan, student_id: owner, subject_id: topics[0].subject_id,
    topic_id: topic, content_id: contents[0].id, scheduled_at: new Date(Date.now() + 3_600_000).toISOString(), estimated_minutes: 25 })
  const moved = await rest('study_plan_items', { id: `eq.${task}`, select: 'estimated_minutes' }, { token: b, method: 'PATCH', payload: { estimated_minutes: 30 } })
  requireValue(moved[0]?.estimated_minutes === 30)
  const session = await rpc('start_study_session', b, { p_plan_item_id: task })
  await rpc('finish_study_session', b, { p_session_id: session }, [200, 204])
  const finished = await rest('study_sessions', { id: `eq.${session}`, select: 'ended_at' }, { token: b })
  requireValue(finished.length === 1 && finished[0].ended_at)
  requireValue((await rest('learning_path_items', { id: `eq.${item}`, select: 'id' }, { token: a })).length === 0)
  console.log('OK: trilha, atividade reagendada, sessão finalizada e RLS')

  phase = 'redação e envio da versão'
  const essay = await insert('essays', b, { student_id: owner, title: marker, theme: 'Tema fictício' })
  const version = await insert('essay_versions', b, { essay_id: essay, version_number: 1, body: 'Bibliotecas fictícias ampliam o acesso à leitura.' })
  await rest('essay_submissions', null, { token: b, method: 'POST', payload: { version_id: version }, statuses: [201], prefer: 'return=minimal' })
  requireValue((await rest('essay_submissions', { version_id: `eq.${version}`, select: 'version_id' }, { token: b })).length === 1)
  requireValue((await rest('essay_versions', { id: `eq.${version}`, select: 'id' }, { token: a })).length === 0)
  console.log('OK: versão de redação, envio e proteção da conta')
  console.log('Validação conectada concluída. Os registros fictícios foram preservados para conferência.')
}

main().catch(error => {
  const detail = Number.isInteger(error.status) ? ` (HTTP ${error.status})` : ''
  console.error(`Validação interrompida na etapa: ${phase}${detail}.`)
  process.exitCode = 1
})
