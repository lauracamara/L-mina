import { lazy, useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import App from '../App'
import { supabase } from '../lib/supabase'
import { AcademicNotice, academicDemo } from './academic'
import { AuthScreen, useSession } from './auth'
import type { AuthPage } from './auth'
import { defaultRoutine, modeName, readLocal, saveLocal, validRoutine } from './model'
import type { Mode, Profile, Routine } from './model'
import { canManageCatalog, profile, saveProfile } from './services'
import { Loading, ModuleContent, Notice, Status, useResource } from './ui'
import { tutorEnabled } from './assistant-client'
import { useTutorConversation } from './tutor-conversation'
import './portal.css'
import './tutor.css'

const TutorPanel = lazy(() => import('./tutor-panel'))
const LearningPage = lazy(async () => ({ default: (await import('./pages')).LearningPage }))

const pages = [
  ['painel', 'Visão geral'], ['biblioteca', 'Biblioteca'], ['questoes', 'Questões'],
  ['cronograma', 'Cronograma'], ['progresso', 'Progresso'], ['erros', 'Caderno de erros'], ['trilhas', 'Trilhas'],
  ['simulados', 'Simulados'], ['diagnostico', 'Diagnóstico'], ['redacao', 'Redação'],
  ['editais', 'Editais'], ['perfil', 'Meu perfil'], ['administracao', 'Administração'], ['tutor', 'Tutor Lúmina'],
] as const
export type Page = typeof pages[number][0]
const navigationGroups = [
  ['estudar', 'Estudar', ['painel', 'diagnostico', 'cronograma', 'trilhas', 'biblioteca', 'questoes', 'simulados', 'redacao']],
  ['acompanhar', 'Acompanhar', ['erros', 'progresso']],
  ['conta', 'Conta e recursos', ['editais', 'perfil', 'administracao']],
] as const satisfies ReadonlyArray<readonly [string, string, readonly Page[]]>
type SidebarIconName = typeof navigationGroups[number][2][number] | 'sair'
const sidebarIconPaths: Record<SidebarIconName, string> = {
  painel: 'M4 4h7v7H4zM15 4h5v7h-5zM4 15h7v5H4zM15 15h5v5h-5z',
  diagnostico: 'M7 5H5v15h14V5h-2M9 3h6v4H9zM8 14h2l2-4 2 6 2-2',
  cronograma: 'M4 6h16v14H4zM8 3v5m8-5v5M4 10h16m-12 5h3',
  trilhas: 'M5 5a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm10 14a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM9 5h7a3.5 3.5 0 0 1 0 7H8a3.5 3.5 0 0 0 0 7h7',
  biblioteca: 'M3 5h5v14H3zM8 5h5v14H8zM14 6l4-1 3 13-4 1z',
  questoes: 'M8 4H5v16h14V4h-3M8 3h8v3H8zM8 13l2 2 5-5',
  simulados: 'M9 3h6m-3 0v3m6 2 2-2m-1 7a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-7-3v4l2 1',
  redacao: 'M12 19h8M5 19l1-4L16 5l3 3L9 18l-4 1Zm9-12 3 3',
  erros: 'M7 4h13v16H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm1 0v16m4-10 4 4m0-4-4 4',
  progresso: 'M4 4v16h16M8 16l4-4 3 2 5-6m-4 0h4v4',
  editais: 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
  perfil: 'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1',
  administracao: 'M4 7h16M4 17h16M9 4v6m6 4v6',
  sair: 'M11 5H5v14h6m-2-7h11m-4-4 4 4-4 4',
}

function SidebarIcon({ name }: { name: SidebarIconName }) {
  return <svg aria-hidden="true" focusable="false" className="ln-nav-icon" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path d={sidebarIconPaths[name]} />
  </svg>
}

type Theme = 'light' | 'dark'
const authPages = new Set(['entrar', 'cadastro', 'recuperar', 'nova-senha'])
const tutorPages = new Set<Page>(['painel', 'biblioteca', 'questoes', 'cronograma', 'progresso', 'erros', 'trilhas', 'redacao', 'editais'])

export function Lumina() {
  const [route, setRoute] = useState(location.pathname + location.search)
  const [theme, setTheme] = useState<Theme>(() => {
    const preference = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    return readLocal('theme', preference) === 'dark' ? 'dark' : 'light'
  })
  const { session, pending } = useSession()
  const go = useCallback((path: string, replace = false) => {
    if (path !== location.pathname + location.search) {
      if (replace) history.replaceState(null, '', path)
      else history.pushState(null, '', path)
      setRoute(path)
      window.scrollTo(0, 0)
    }
  }, [])
  useEffect(() => {
    const update = () => setRoute(location.pathname + location.search)
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  const [pathname, query] = route.split('?')
  const [, area, requested] = pathname.split('/')
  const demo = area === 'demo'
  const page = pages.find(item => item[0] === requested)?.[0] ?? 'painel'
  const focus = new URLSearchParams(query).get(page === 'biblioteca' || page === 'cronograma' ? 'assunto' : 'questao') ?? undefined
  useEffect(() => {
    document.title = area === 'demo' || area === 'app'
      ? `${pages.find(item => item[0] === page)?.[1]} · Lúmina` : 'Lúmina · Da base à aprovação'
  }, [area, page])
  useEffect(() => {
    if (area === 'app' && !pending && !session) go('/entrar', true)
  }, [area, pending, session, go])

  if (area === 'app' && (pending || !session)) return <main className="ln-transition" data-theme={theme}>
    {pending ? <Loading message="Verificando acesso…" /> : <Notice>Redirecionando para o login…</Notice>}
  </main>
  if (demo || (area === 'app' && session)) {
    const user = demo ? 'demonstracao' : session?.user.id ?? ''
    return <Workspace key={user} demo={demo} user={user} page={page} focus={focus} go={go} savedRoutine={session?.user.user_metadata.lumina_routine}
      theme={theme} onThemeChange={() => {
        const next = theme === 'light' ? 'dark' : 'light'
        saveLocal('theme', next)
        setTheme(next)
      }} />
  }
  if (authPages.has(area)) return <AuthScreen key={area} page={area as AuthPage} session={session} pending={pending} go={go} theme={theme} />
  return <App theme={theme} />
}

function Workspace({ demo, user, page, focus, go, savedRoutine, theme, onThemeChange }: {
  demo: boolean; user: string; page: Page; focus?: string; go: (path: string, replace?: boolean) => void; savedRoutine: unknown
  theme: Theme; onThemeChange: () => void
}) {
  const prefix = demo ? '/demo' : '/app'
  const key = `${user}:routine`
  const [routine, setRoutine] = useState<Routine>(() => {
    if (!demo) return validRoutine(savedRoutine) ? savedRoutine : defaultRoutine
    const local: unknown = readLocal(key, defaultRoutine)
    return validRoutine(local) ? local : defaultRoutine
  })
  const [menu, setMenu] = useState(false)
  const [tutorOpen, setTutorOpen] = useState(false)
  const tutorButton = useRef<HTMLButtonElement>(null)
  const tutorOrigin = useRef(`${prefix}/painel`)
  const tutor = useTutorConversation(!demo && tutorEnabled)
  const menuButton = useRef<HTMLButtonElement>(null)
  const navigation = useRef<HTMLElement>(null)
  const [signOutError, setSignOutError] = useState(false)
  const [savingMode, setSavingMode] = useState(false)
  const [modeError, setModeError] = useState(false)
  const load = useCallback(async () => demo ? { id: user, display_name: readLocal('demo:name', 'Estudante') } : profile(user), [demo, user])
  const { resource, refresh } = useResource(load)
  const loadCatalogAccess = useCallback(async () => demo || await canManageCatalog(), [demo])
  const { resource: catalogAccess } = useResource(loadCatalogAccess)
  const showAdministration = demo || (catalogAccess.state === 'ready' && catalogAccess.data)
  const showTutorDock = tutorPages.has(page) && resource.state === 'ready' && Boolean(resource.data)
  useEffect(() => {
    const main = document.getElementById('area-estudo')
    if (main) {
      main.scrollTop = 0
      main.focus({ preventScroll: true })
    }
  }, [page, focus])
  useEffect(() => {
    if (!menu) return
    navigation.current?.querySelector('a')?.focus()
  }, [menu])

  const navigate = (dest: string) => { setMenu(false); setTutorOpen(false); go(dest) }
  function closeTutor() {
    setTutorOpen(false)
    requestAnimationFrame(() => tutorButton.current?.focus({ preventScroll: true }))
  }
  function expandTutor() {
    tutorOrigin.current = location.pathname + location.search
    navigate(`${prefix}/tutor`)
  }
  function returnToTutorWindow() {
    navigate(tutorOrigin.current)
    setTutorOpen(true)
  }
  async function updateMode(value: Mode) {
    if (savingMode || value === routine.mode) return
    setModeError(false)
    setSavingMode(true)
    const next = { ...routine, mode: value }
    try {
      if (demo) saveLocal(key, next)
      else {
        if (!supabase) throw new Error('Ambiente indisponível.')
        const { error } = await supabase.auth.updateUser({ data: { lumina_routine: next } })
        if (error) throw error
      }
      setRoutine(next)
    } catch { setModeError(true) } finally { setSavingMode(false) }
  }
  async function logout() {
    try {
      if (supabase && !demo && (await supabase.auth.signOut()).error) throw new Error()
      go(demo ? '/' : '/entrar', true)
    } catch { setSignOutError(true) }
  }

  return <div className={`ln-shell${showTutorDock ? ' ln-shell-tutor' : ''}`} data-theme={theme} onKeyDown={event => {
    if (event.key === 'Escape' && menu) { setMenu(false); menuButton.current?.focus() }
  }}>
    <a className="skip-link" href="#area-estudo">Pular para a área de estudo</a>
    <header className="ln-topbar">
      <button type="button" className="ln-menu ln-icon-button" ref={menuButton} aria-expanded={menu} aria-controls="ln-sidebar" onClick={() => setMenu(value => !value)}>{menu ? 'Fechar menu' : 'Abrir menu'}</button>
      <span className="ln-top-label">Meus estudos</span>
      <div className="ln-controls">
        <select aria-label="Modalidade de estudo" value={routine.mode} disabled={savingMode || (!demo && (page === 'perfil' || resource.state !== 'ready' || !resource.data))}
          onChange={event => void updateMode(event.target.value as Mode)}>
          {Object.entries(modeName).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button className="ln-icon-button" type="button" aria-label="Modo escuro" aria-pressed={theme === 'dark'} onClick={onThemeChange}>
          <span key={theme} className="motion-theme-icon" aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span>
        </button>
      </div>
    </header>
    <aside id="ln-sidebar" className={`ln-sidebar${menu ? ' ln-sidebar-open' : ''}`}>
      <a className="ln-brand" href="/">Lúmina<span>.</span></a>
      <nav aria-label="Área do estudante" id="ln-nav" ref={navigation}>
        {navigationGroups.map(([id, title, paths]) => <div className="ln-nav-group" key={id}>
          <h2 id={`ln-nav-${id}`} className="ln-nav-title">{title}</h2>
          <ul aria-labelledby={`ln-nav-${id}`}>{paths.map(path => {
            const entry = pages.find(item => item[0] === path)
            if (!entry || (path === 'administracao' && !showAdministration)) return null
            return <li key={path}><a href={`${prefix}/${path}`} aria-current={page === path ? 'page' : undefined}
              onClick={event => {
                if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
                event.preventDefault()
                navigate(`${prefix}/${path}`)
                document.getElementById('area-estudo')?.focus({ preventScroll: true })
              }}>
              <SidebarIcon name={path} />
              <span>{entry[1]}</span>
            </a></li>
          })}</ul>
        </div>)}
      </nav>
      <button type="button" className="ln-sign-out" onClick={logout}>
        <SidebarIcon name="sair" />
        {demo ? 'Voltar ao início' : 'Encerrar sessão'}
      </button>
    </aside>
      <main id="area-estudo" className="ln-main" tabIndex={-1}>
        {academicDemo && <AcademicNotice />}
        {demo && <p className="ln-demo">Os registros da área sem conta ficam neste navegador.</p>}
        {signOutError && <Notice kind="error">Não foi possível encerrar a sessão. Tente novamente.</Notice>}
        {modeError && <Notice kind="error">Não foi possível salvar a modalidade. A seleção anterior foi mantida.</Notice>}
        <Status resource={resource} retry={refresh}>{student => !student || page === 'perfil' ?
          <ProfileForm key={`${user}:${student?.display_name ?? 'novo'}`} user={user} student={student} demo={demo} routine={routine} onSave={next => {
            if (demo) saveLocal(key, next)
            setRoutine(next); refresh(); navigate(`${prefix}/painel`)
          }} /> : page === 'tutor' ? <ModuleContent key="tutor">
          <TutorPanel state={tutor} floating={false} onSwitch={returnToTutorWindow} />
        </ModuleContent> : <div className="motion-route" key={`${page}:${routine.mode}:${focus ?? ''}`}>
          <ModuleContent>
          <LearningPage demo={demo} page={page} focus={focus} student={student} routine={routine}
            open={(dest, target) => {
              const parameter = dest === 'biblioteca' || dest === 'cronograma' ? 'assunto' : 'questao'
              const query = target ? `?${new URLSearchParams({ [parameter]: target })}` : ''
              navigate(`${prefix}/${dest}${query}`)
            }} />
          </ModuleContent>
        </div>}</Status>
      </main>
    {showTutorDock && <div className="ln-tutor-dock">
      <button className="ln-tutor-launcher" type="button" ref={tutorButton} aria-label="Abrir Tutor Lúmina"
        aria-haspopup="dialog" aria-expanded={tutorOpen} aria-controls={tutorOpen ? 'ln-tutor-dialog' : undefined} onClick={() => setTutorOpen(true)}>
        <span className="ln-tutor-glyph" aria-hidden="true">···</span>
      </button>
      {tutorOpen && <ModuleContent>
        <TutorPanel state={tutor} floating onClose={closeTutor} onSwitch={expandTutor} />
      </ModuleContent>}
    </div>}
  </div>
}

function ProfileForm({ user, student, demo, routine, onSave }: {
  user: string; student: Profile | null; demo: boolean; routine: Routine; onSave: (routine: Routine) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [profileSaved, setProfileSaved] = useState(Boolean(student))
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const next = { mode: form.get('mode'), goal: String(form.get('goal')).trim(),
      minutes: Number(form.get('minutes')), days: Number(form.get('days')) }
    if (!name || !validRoutine(next)) { setError(true); return }
    setBusy(true); setError(false)
    try {
      if (demo) saveLocal('demo:name', name)
      else {
        if (!supabase) throw new Error('Serviço indisponível.')
        await saveProfile(user, name, profileSaved)
        setProfileSaved(true)
        const { error: preferencesError } = await supabase.auth.updateUser({ data: { lumina_routine: next } })
        if (preferencesError) throw preferencesError
      }
      onSave(next)
    } catch { setError(true) } finally { setBusy(false) }
  }
  return <section className="ln-onboarding ln-card">
    <h1>{student ? 'Meu perfil' : 'Organize seu primeiro ciclo de estudos'}</h1>
    <p>Escolha o que deseja estudar e a rotina que cabe na sua semana.</p>
    <form className="ln-form" onSubmit={submit}>
      <label>{academicDemo ? 'Nome fictício' : 'Como devemos chamar você?'}
        <input name="name" defaultValue={student?.display_name ?? ''} autoComplete={academicDemo ? 'off' : 'name'} required maxLength={80} />
      </label>
      <fieldset className="ln-mode"><legend>Modalidade</legend>{Object.entries(modeName).map(([value, label]) =>
        <label className="ln-choice" key={value}><input name="mode" value={value} type="radio" defaultChecked={routine.mode === value} />{label}</label>)}</fieldset>
      <label>Objetivo de estudo<input name="goal" placeholder="Ex.: revisar matemática para a próxima prova" defaultValue={routine.goal} maxLength={100} /></label>
      <div className="ln-fields">
        <label>Minutos por dia<input name="minutes" type="number" inputMode="numeric" min={5} max={480} defaultValue={routine.minutes} required /></label>
        <label>Dias por semana<input name="days" type="number" inputMode="numeric" min={1} max={7} defaultValue={routine.days} required /></label>
      </div>
      <small>{demo ? 'O objetivo e a rotina ficam salvos neste navegador.' : 'O objetivo e a rotina são salvos na conta.'}</small>
      {error && <Notice kind="error">Não foi possível salvar todos os dados. Confira o formulário e tente novamente.</Notice>}
      <button className="ln-button" disabled={busy}>{busy ? 'Salvando…' : student ? 'Salvar preferências' : 'Começar a estudar'}</button>
    </form>
  </section>
}
