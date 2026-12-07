import { lazy, Suspense, useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { demoAnswer, formatDate, localDate, modeName } from './model'
import type { Choice, Profile, Question, Routine } from './model'
import type { Page } from './Lumina'
import { answerTimeline } from './learning'
import { examNotices, learningMastery } from './catalog-support'
import { StudyAssistant } from './assist'
import * as service from './services'
import { ActivityBar, Empty, Heading, Loading, Notice, Status, useAction, useResource } from './ui'

const Editorial = lazy(async () => ({ default: (await import('./editorial')).Editorial }))
const Notices = lazy(async () => ({ default: (await import('./editorial')).Notices }))
const WritingLab = lazy(async () => ({ default: (await import('./writing')).WritingLab }))
const LearningPaths = lazy(async () => ({ default: (await import('./paths')).LearningPaths }))

const journey = [
  ['Diagnosticar', 'diagnostico'], ['Planejar', 'cronograma'], ['Aprender', 'biblioteca'],
  ['Praticar', 'questoes'], ['Compreender', 'erros'], ['Revisar', 'trilhas'], ['Evoluir', 'progresso'],
] as const satisfies ReadonlyArray<readonly [string, Page]>

type Props = { demo: boolean; page: Page; focus?: string; student: Profile; routine: Routine; open: (page: Page, target?: string) => void }
type Scope = Props & { user: string }

export function LearningPage(props: Props) {
  const scope = { ...props, user: props.student.id }
  switch (props.page) {
    case 'biblioteca': return <Library {...scope} />
    case 'questoes': return <Practice {...scope} />
    case 'cronograma': return <Schedule {...scope} />
    case 'erros': return <Mistakes {...scope} />
    case 'simulados': return <Simulation {...scope} />
    case 'diagnostico': return <Diagnosis {...scope} />
    case 'editais': return <Suspense fallback={<Loading />}><Notices demo={props.demo} openTopic={id => props.open('biblioteca', id)} /></Suspense>
    case 'trilhas': return <Suspense fallback={<Loading />}><LearningPaths demo={scope.demo} user={scope.user} mode={scope.routine.mode}
      openTopic={id => props.open('biblioteca', id)} scheduleTopic={id => props.open('cronograma', id)} /></Suspense>
    case 'redacao': return <Suspense fallback={<Loading />}><WritingLab demo={scope.demo} user={scope.user} mode={scope.routine.mode} /></Suspense>
    case 'administracao': return <Suspense fallback={<Loading />}><Editorial demo={props.demo} /></Suspense>
    default: return <Dashboard {...scope} />
  }
}

function Dashboard({ demo, page, user, routine, student, open }: Scope) {
  const load = useCallback(() => service.learningSnapshot(demo, user, routine.mode), [demo, user, routine.mode])
  const result = useResource(load)
  const loadReviews = useCallback(() => demo ? Promise.resolve([]) : learningMastery(routine.mode), [demo, routine.mode])
  const reviews = useResource(loadReviews)
  const isProgress = page === 'progresso'
  return <>
    {isProgress ? <Heading title="Meu progresso">{demo ? 'Acompanhe os registros da modalidade nesta demonstração.' : 'Acompanhe as últimas 200 tentativas e sessões registradas na sua conta, em todas as modalidades.'}</Heading> :
      <section className="ln-dashboard-heading"><div>
        <p className="ln-dashboard-eyebrow">{modeName[routine.mode]} · Meus estudos</p>
        <h1>Olá, {student.display_name.split(' ')[0]}.</h1>
        {routine.goal && <p>{routine.goal}</p>}
      </div><div className="ln-dashboard-routine"><span>{routine.minutes} min por dia · {routine.days} dias por semana</span>
        <button className="ln-link-button" onClick={() => open('perfil')}>Editar rotina</button></div></section>}
    <Status resource={result.resource} retry={result.refresh}>{({ attempts, sessions, evidence, habit }) => {
      const correct = attempts.filter(item => item.is_correct).length
      const done = sessions.filter(item => item.ended_at)
      const elapsed = done.reduce((total, item) => total + Math.max(0, Date.parse(item.ended_at ?? '') - Date.parse(item.started_at)), 0)
      const minutes = Math.floor(elapsed / 60000)
      const indicators = <dl className="ln-metrics">
        <div><dt>Respostas registradas{demo ? '' : ' na conta'}</dt><dd>{attempts.length}</dd></div>
        <div><dt>Acertos</dt><dd>{attempts.length ? `${Math.round(correct / attempts.length * 100)}%` : '—'}</dd></div>
        <div><dt>Tempo estudado</dt><dd>{elapsed > 0 && minutes === 0 ? '< 1 min' : `${minutes} min`}</dd></div>
      </dl>
      return <>
        {!isProgress && <section className="ln-grid ln-dashboard-focus" aria-label="Orientação de estudo e constância">
          <article className="ln-card ln-recommendation ln-focus-surface">
            <p className="ln-dashboard-eyebrow">Próxima atividade</p>
            {evidence.recommendation ? <>
              <h2>{evidence.recommendation.kind === 'review' ? 'Retome sua última dificuldade' : 'Resolva uma questão de prática'}</h2>
              <p>{evidence.recommendation.question.prompt}</p>
              <button className="ln-button" onClick={() => open('questoes', evidence.recommendation?.question.id)}>Abrir questão <span className="motion-arrow" aria-hidden="true">→</span></button>
            </> : evidence.catalogExhausted ? <>
              <h2>Consolide o que estudou</h2>
              <p>Você já respondeu às questões disponíveis nesta modalidade.</p>
              <button className="ln-button" onClick={() => open('trilhas')}>Abrir minhas trilhas</button>
            </> : <>
              <h2>Comece pela biblioteca</h2>
              <p>As recomendações de prática aparecem quando há questões publicadas nesta modalidade.</p>
              <button className="ln-button" onClick={() => open('biblioteca')}>Consultar biblioteca</button>
            </>}
          </article>
          <article className="ln-card ln-habit">
            <h2>Meta da semana</h2>
            <div className="ln-row"><strong>{habit.weekDays} de {routine.days} dias</strong><span>{habit.streak} dia{habit.streak !== 1 ? 's' : ''} em sequência</span></div>
            <ActivityBar value={Math.min(habit.weekDays, routine.days)} max={routine.days} label="Dias ativos em relação à meta semanal" />
            {habit.weekDays >= routine.days
              ? <Notice kind="success">Você alcançou sua meta desta semana.</Notice>
              : <p>Faltam {routine.days - habit.weekDays} {routine.days - habit.weekDays === 1 ? 'dia de estudo' : 'dias de estudo'} para a meta desta semana.</p>}
            <details><summary>Marcos de estudo</summary>
              <ul className="ln-list ln-milestones">{habit.milestones.map(milestone => <li key={milestone.title}>
                <strong>{milestone.title}</strong><span>{milestone.earned ? 'Conquistado' : 'Pendente'}</span>
              </li>)}</ul>
            </details>
          </article>
        </section>}
        {!isProgress && <details className="ln-dashboard-disclosure ln-journey">
          <summary>Sua jornada de estudo</summary>
          <ol>{journey.map(([label, destination]) =>
            <li key={label}><button className="ln-link-button" onClick={() => open(destination)}>{label}</button></li>)}</ol>
        </details>}
        <section className="ln-section" aria-labelledby="study-indicators">
          <div className="ln-row"><h2 id="study-indicators">{isProgress ? 'Indicadores de estudo' : 'Seu progresso'}</h2>
            {!isProgress && <button className="ln-link-button" onClick={() => open('progresso')}>Ver progresso completo</button>}
          </div>
          {isProgress ? indicators : <details className="ln-dashboard-disclosure">
            <summary>Ver indicadores de estudo</summary>{indicators}
          </details>}
        </section>
        {reviews.resource.state === 'ready' && (() => {
          const titles = new Map(evidence.topics.map(([id, details]) => [id, details.name]))
          const due = new Map<string, string>()
          for (const row of reviews.resource.data) {
            if (row.review_due <= localDate() && (!due.has(row.topic_id) || row.review_due < due.get(row.topic_id)!)) due.set(row.topic_id, row.review_due)
          }
          return due.size > 0 && <section className="ln-card ln-section"><h2>Revisões previstas</h2>
            <ul className="ln-list">{[...due.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(([id, date]) =>
              <li className="ln-row ln-editorial-row" key={id}>
                <div><strong>{titles.get(id) ?? 'Assunto da trilha'}</strong><p>Prazo em <time dateTime={date}>{new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR')}</time></p></div>
                <button className="ln-button ln-secondary" onClick={() => open('cronograma', id)}>Agendar revisão</button>
              </li>)}</ul>
          </section>
        })()}
        {isProgress && evidence.topics.length > 0 && <section className="ln-section">
          <h2>Evidências por assunto</h2><p>Considera a última resposta de cada questão publicada. O avanço de nível segue os critérios pedagógicos do projeto.</p>
          <ul className="ln-list">{evidence.topics.map(([id, item]) => <li className="ln-card ln-row" key={id}>
            <strong>{item.name}</strong><span>{item.recentCorrect} de {item.seen} com último acerto · {item.pending} para revisar</span>
          </li>)}</ul>
        </section>}
        {isProgress && <><PracticeTimeline attempts={attempts} /><h2>Últimas respostas</h2>
          {attempts.length ? <ul className="ln-list">{attempts.slice(0, 10).map(item => <li className="ln-card ln-row" key={item.id}>
            <strong>{item.is_correct ? 'Resposta correta' : 'Resposta incorreta'}</strong><time dateTime={item.answered_at}>{formatDate(item.answered_at)}</time>
          </li>)}</ul> : <Empty title="Sem respostas registradas">Resolva uma questão de prática para começar a acompanhar seu progresso.</Empty>}</>}
      </>
    }}</Status>
  </>
}

function PracticeTimeline({ attempts }: { attempts: Parameters<typeof answerTimeline>[0] }) {
  const days = answerTimeline(attempts)
  const max = Math.max(1, ...days.map(day => day.total))
  return <section className="ln-card ln-section ln-timeline"><h2>Prática nos últimos sete dias</h2>
    <ul className="ln-list">{days.map(day => <li key={day.date}>
      <time dateTime={day.date}>{new Date(`${day.date}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</time>
      <span>{day.correct} de {day.total} com acerto</span>
      <ActivityBar value={day.total} max={max} />
    </li>)}</ul>
  </section>
}

const levels: Record<string, string> = { basic: 'Básico', intermediate: 'Intermediário', advanced: 'Avançado', exam: 'Nível de prova' }

function Library({ demo, routine, focus }: Scope) {
  const load = useCallback(() => service.library(demo, routine.mode), [demo, routine.mode])
  const result = useResource(load)
  const [filter, setFilter] = useState('')
  const [topicFilter, setTopicFilter] = useState(focus ?? '')
  const [level, setLevel] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState('')
  return <><Heading title="Biblioteca">Materiais para {modeName[routine.mode]}, organizados por disciplina.</Heading>
    <Status resource={result.resource} retry={result.refresh}>{({ lessons, subjects, topics }) => {
      const subjectOf = (topic: string) => topics.find(item => item.id === topic)?.subject_id
      const current = lessons.find(item => item.id === selected)
      if (current) return <article className="ln-card ln-reading">
        <button className="ln-button ln-secondary" onClick={() => setSelected('')}>Voltar à biblioteca</button>
        <h2>{current.title}</h2>
        {current.body ? current.body.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>) :
          <Notice>O anexo deste material ainda não está disponível nesta interface.</Notice>}
      </article>
      const visibleTopicIds = new Set(lessons.map(lesson => lesson.topic_id))
      const availableTopics = topics.filter(topic => topic.id === topicFilter ||
        ((!filter || topic.subject_id === filter) && visibleTopicIds.has(topic.id)))
      const list = lessons.filter(item => (!filter || subjectOf(item.topic_id) === filter) &&
        (!topicFilter || item.topic_id === topicFilter) && (!level || item.learning_level === level) &&
        item.title.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')))
      return <>
        <div className="ln-filter"><label>Buscar conteúdo<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
          <label>Disciplina<select value={filter} onChange={event => { setFilter(event.target.value); setTopicFilter('') }}><option value="">Todas</option>
            {subjects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label>Assunto<select value={topicFilter} onChange={event => setTopicFilter(event.target.value)}><option value="">Todos</option>
            {topicFilter && !availableTopics.some(topic => topic.id === topicFilter) && <option value={topicFilter}>Assunto indicado</option>}
            {availableTopics.map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label>
          <label>Nível<select value={level} onChange={event => setLevel(event.target.value)}><option value="">Todos</option>
            {Object.entries(levels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label></div>
        {list.length ? <div className="ln-library-list">{list.map(item => <article className="ln-lesson" key={item.id}>
          <div><h2>{item.title}</h2><p>{subjects.find(subject => subject.id === subjectOf(item.topic_id))?.name ?? 'Material de estudo'} · {levels[item.learning_level]}</p></div>
          <button className="ln-button ln-secondary" onClick={() => setSelected(item.id)}>Abrir material</button>
        </article>)}</div> : <>
          <Empty title="Nenhum material encontrado">Ajuste os filtros ou volte mais tarde para consultar novos conteúdos.</Empty>
          {(search || filter || topicFilter || level) && <button className="ln-button ln-secondary ln-spaced" onClick={() => {
            setSearch(''); setFilter(''); setTopicFilter(''); setLevel('')
          }}>Limpar filtros</button>}
        </>}
      </>
    }}</Status>
  </>
}

function Options({ choices, selected, select, disabled }: { choices: Choice[]; selected: string; select: (id: string) => void; disabled?: boolean }) {
  return <fieldset className="ln-options" disabled={disabled}><legend>Alternativas</legend>{choices.map((choice, index) =>
    <label className="ln-choice" key={choice.id}><input type="radio" name="answer" checked={choice.id === selected}
      onChange={() => select(choice.id)} value={choice.id} /><span aria-hidden="true">{String.fromCharCode(65 + index)}.</span>{choice.body}</label>
  )}</fieldset>
}

function Practice({ demo, routine, focus, open }: Scope) {
  const load = useCallback(async () => {
    const [questions, taxonomy] = await Promise.all([service.practice(demo, routine.mode), service.taxonomy(demo)])
    return { questions, ...taxonomy }
  }, [demo, routine.mode])
  const result = useResource(load)
  const [subject, setSubject] = useState('')
  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [chosenIndex, setIndex] = useState<number | null>(null)
  const [choice, setChoice] = useState('')
  const [feedback, setFeedback] = useState<{ is_correct: boolean; explanation: string | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>, question: Question) {
    event.preventDefault()
    if (!choice || busy || feedback) return
    setBusy(true); setError(false)
    try { setFeedback(await service.answerPractice(demo, routine.mode, question.id, choice)) }
    catch { setError(true) } finally { setBusy(false) }
  }
  function next(target: number) { setIndex(target); setChoice(''); setFeedback(null); setError(false) }

  return <><Heading title="Questões de prática">Responda e confira a resolução após cada tentativa.</Heading>
    <Status resource={result.resource} retry={result.refresh}>{({ questions, subjects, topics }) => {
      const subjectByTopic = new Map(topics.map(item => [item.id, item.subject_id]))
      const visible = new Set(questions.map(item => item.topic_id))
      const items = questions.filter(item => (!subject || subjectByTopic.get(item.topic_id) === subject) &&
        (!topic || item.topic_id === topic) && (!difficulty || item.difficulty_label === difficulty))
      const filteredTopics = topics.filter(item => visible.has(item.id) && (!subject || item.subject_id === subject))
      const difficulties = [...new Set(questions.flatMap(item => item.difficulty_label ? [item.difficulty_label] : []))].sort()
      const index = chosenIndex ?? Math.max(0, items.findIndex(item => item.id === focus))
      const question = items[index]
      return <><div className="ln-filter">
        <label>Disciplina<select value={subject} disabled={busy} onChange={event => { setSubject(event.target.value); setTopic(''); next(0) }}>
          <option value="">Todas</option>{subjects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Assunto<select value={topic} disabled={busy} onChange={event => { setTopic(event.target.value); next(0) }}>
          <option value="">Todos</option>{filteredTopics.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Dificuldade<select value={difficulty} disabled={busy} onChange={event => { setDifficulty(event.target.value); next(0) }}>
          <option value="">Todas</option>{difficulties.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
      </div>
      {question ? <article className="ln-card ln-question">
        <div className="ln-row"><span className="ln-tag">{question.difficulty_label ?? 'Prática'}</span><span>Questão {index + 1} de {items.length}</span></div>
        <h2>{question.prompt}</h2><form className="ln-form" onSubmit={event => submit(event, question)}>
          <Options choices={question.options} selected={choice} select={setChoice} disabled={busy || Boolean(feedback)} />
          {error && <Notice kind="error">Não foi possível registrar a resposta. Tente novamente.</Notice>}
          {feedback ? <Notice kind={feedback.is_correct ? 'success' : 'error'}>
            <strong>{feedback.is_correct ? 'Resposta correta.' : 'Resposta incorreta.'}</strong> {feedback.explanation}</Notice> :
            <button className="ln-button" disabled={!choice || busy}>{busy ? 'Registrando…' : 'Confirmar resposta'}</button>}
        </form>
        {feedback && <div className="ln-feedback-links">
          {feedback.is_correct
            ? <button type="button" className="ln-link-button" onClick={() => open('progresso')}>Ver meu progresso</button>
            : <>
              <button type="button" className="ln-link-button" onClick={() => open('biblioteca', question.topic_id)}>Revisar o assunto na biblioteca</button>
              <button type="button" className="ln-link-button" onClick={() => open('erros')}>Abrir caderno de erros</button>
            </>}
        </div>}
        {feedback && !demo && <StudyAssistant purpose="explanation" questionId={question.id} />}
        <div className="ln-actions">
          <button className="ln-button ln-secondary" disabled={index === 0 || busy} onClick={() => next(index - 1)}>Anterior</button>
          <button className="ln-button ln-secondary" disabled={busy || index === items.length - 1} onClick={() => next(index + 1)}>Próxima</button>
        </div>
      </article> : <Empty title="Sem questões disponíveis">
        {questions.length ? 'Ajuste os filtros para ver outras questões.' : 'As questões de prática aparecem após a publicação no catálogo.'}
      </Empty>}
      </>
    }}</Status>
  </>
}

function Mistakes({ demo, user, routine, open }: Scope) {
  const load = useCallback(() => service.learningSnapshot(demo, user, routine.mode), [demo, user, routine.mode])
  const result = useResource(load)
  return <><Heading title="Caderno de erros">Questões cuja última resposta foi incorreta. Um novo acerto retira a questão desta lista.</Heading>
    <Status resource={result.resource} retry={result.refresh}>{({ evidence }) => evidence.review.length ? <ul className="ln-list">{evidence.review.map(item =>
      <li key={item.id} className="ln-card ln-row"><div><h2>{item.question.prompt}</h2><p>{item.misses} erro{item.misses !== 1 ? 's' : ''} · <time dateTime={item.answered_at}>{formatDate(item.answered_at)}</time></p></div>
        <div className="ln-actions">
          <button className="ln-button ln-secondary" onClick={() => open('questoes', item.question_id)}>Revisar questão</button>
          <button className="ln-link-button" onClick={() => open('biblioteca', item.question.topic_id)}>Ver materiais do assunto</button>
        </div></li>
    )}</ul> : <Empty title="Sem revisão pendente">As questões de prática que pedem atenção aparecerão aqui.</Empty>}</Status>
    <button className="ln-button ln-secondary ln-spaced" onClick={() => open('questoes')}>Praticar questões</button></>
}

function Schedule({ demo, user, routine, focus }: Scope) {
  const load = useCallback(() => service.schedule(demo, user, routine.mode), [demo, user, routine.mode])
  const result = useResource(load)
  const action = useAction(result.refresh)
  const [editing, edit] = useState('')
  return <><Heading title="Cronograma">Distribua o estudo e registre suas sessões de {modeName[routine.mode]}.</Heading>
    {!demo && <StudyAssistant purpose="study-plan" />}
    {action.error && <Notice kind="error">Não foi possível salvar a atividade. Confira os dados e tente novamente.</Notice>}
    <Status resource={result.resource} retry={result.refresh}>{({ plans, tasks, subjects, topics, sessions }) => {
      const suggested = topics.find(topic => topic.id === focus)
      return <>
      <section className="ln-card"><h2>{plans.length ? 'Agendar estudo' : 'Criar plano'}</h2>
        {suggested && <p>Revisão sugerida para {suggested.name}. Escolha o horário que cabe na sua rotina.</p>}
        <form className="ln-form" onSubmit={event => {
          event.preventDefault(); const fields = new FormData(event.currentTarget)
          if (!plans.length) void action.run(() => service.addPlan(demo, user, routine.mode, String(fields.get('title')).trim()))
          else {
            const subject = String(fields.get('subject'))
            void action.run(() => service.addTask(demo, user, routine.mode, String(fields.get('plan')), subject,
              String(fields.get('time')), Number(fields.get('minutes')), suggested?.subject_id === subject ? suggested.id : undefined))
          }
        }}>
          {!plans.length ? <label>Nome do plano<input name="title" maxLength={90} required /></label> : <div className="ln-fields">
            <label>Plano<select name="plan" required>{plans.map(plan => <option key={plan.id} value={plan.id}>{plan.title}</option>)}</select></label>
            <label>Disciplina<select name="subject" defaultValue={suggested?.subject_id ?? ''} required><option value="">Selecione</option>{subjects.map(subject => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label>
            <label>Data e hora<input type="datetime-local" name="time" required /></label>
            <label>Minutos estimados<input name="minutes" type="number" min={1} max={480} defaultValue={routine.minutes} required /></label>
          </div>}
          {plans.length > 0 && !subjects.length && <Notice>Cadastre disciplinas no catálogo antes de agendar uma atividade.</Notice>}
          <button className="ln-button" disabled={action.busy || (plans.length > 0 && subjects.length === 0)}>{plans.length ? 'Salvar atividade' : 'Criar plano'}</button>
        </form>
      </section>
      <section className="ln-section"><h2>Atividades</h2>
        {tasks.length ? <ul className="ln-list">{[...tasks].sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)).map(task => {
          const active = sessions.find(session => session.plan_item_id === task.id && session.ended_at === null)
          const recorded = sessions.some(session => session.plan_item_id === task.id && session.ended_at !== null)
          return <li key={task.id} className="ln-card ln-row"><div>
            <h3>{subjects.find(subject => subject.id === task.subject_id)?.name ?? 'Disciplina'}</h3>
            <p><time dateTime={task.scheduled_at}>{formatDate(task.scheduled_at)}</time> · {task.estimated_minutes} min{recorded && ' · Sessão registrada'}</p>
          </div>{task.status === 'planned' ? <div className="ln-actions"><button className="ln-button ln-secondary" disabled={action.busy}
            onClick={() => void action.run(() => service.studySession(demo, routine.mode, task.id, active?.id))}>{active ? 'Concluir sessão' : recorded ? 'Nova sessão' : 'Iniciar sessão'}</button>
            {!active && !recorded && <button className="ln-link-button" onClick={() => edit(task.id)}>Reagendar</button>}</div> :
            <span className="ln-tag">{task.status === 'completed' ? 'Concluída' : 'Cancelada'}</span>}
            {editing === task.id && !active && !recorded && task.status === 'planned' && <form className="ln-form" onSubmit={event => {
              event.preventDefault()
              const fields = new FormData(event.currentTarget)
              void action.run(async () => {
                await service.moveTask(demo, user, routine.mode, task, String(fields.get('time')), Number(fields.get('minutes')))
                edit('')
              })
            }}>
              <label>Nova data e hora<input type="datetime-local" name="time" required /></label>
              <label>Nova duração em minutos<input name="minutes" type="number" min={1} max={480} defaultValue={task.estimated_minutes} required /></label>
              <div className="ln-actions"><button className="ln-button" disabled={action.busy}>Salvar novo horário</button>
                <button className="ln-button ln-secondary" type="button" onClick={() => edit('')}>Cancelar</button></div>
            </form>}
          </li>
        })}</ul> : <Empty title="Nenhuma atividade agendada">Crie uma atividade para começar seu cronograma.</Empty>}
      </section>
    </>}}</Status>
  </>
}

function Simulation({ demo, routine, user }: Scope) {
  const load = useCallback(async () => {
    const [questions, history, notices] = await Promise.all([
      service.practice(demo, routine.mode),
      demo ? Promise.resolve([]) : service.practiceSetHistory(user, routine.mode),
      demo || routine.mode !== 'concursos' ? Promise.resolve([]) : examNotices(),
    ])
    return { questions, history, notices }
  }, [demo, routine.mode, user])
  const result = useResource(load)
  const [run, setRun] = useState(() => crypto.randomUUID())
  const [completed, setCompleted] = useState<{ total: number; correct: number }>()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [position, setPosition] = useState(0)
  const [reviewing, setReviewing] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [noticeId, setNoticeId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  function reset() {
    setRun(crypto.randomUUID())
    setAnswers({})
    setPosition(0)
    setReviewing(false)
    setSubmitted(false)
    setCompleted(undefined)
    setError(false)
  }
  return <><Heading title="Simulados">Resolva um conjunto de questões publicadas de prática e confira o resultado ao enviar.</Heading>
      <Status resource={result.resource} retry={result.refresh}>{({ questions: catalog, history, notices }) => {
        const notice = notices.find(item => item.id === noticeId)
        const questions = (notice ? catalog.filter(question => notice.topicIds.includes(question.topic_id)) : catalog).slice(0, 40)
        const question = questions[position]
        const answerCount = questions.filter(item => item.options.some(option => option.id === answers[item.id])).length
        async function grade() {
          if (busy || !questions.length || answerCount !== questions.length) return
          setSubmitted(true)
          setBusy(true)
          setError(false)
          try {
            const selected = questions.map(item => answers[item.id])
            const correct = demo ? questions.filter((item, i) => demoAnswer(item.id, selected[i]).is_correct).length
              : await service.finishPracticeSet(run, routine.mode, questions, selected)
            setCompleted({ total: questions.length, correct })
            if (!demo) result.refresh()
          } catch { setError(true) } finally { setBusy(false) }
        }
        return <>{notices.length > 0 && <div className="ln-filter"><label>Recorte da prática<select value={noticeId}
          disabled={answerCount > 0 || busy || Boolean(completed)} onChange={event => {
            setNoticeId(event.target.value); reset()
          }}>
          <option value="">Questões publicadas da modalidade</option>
          {notices.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select></label></div>}
        {completed ? <article className="ln-card ln-question"><h2>{completed.correct} de {completed.total} respostas corretas</h2>
            <p>{demo ? 'Resultado da demonstração calculado após o envio.' : 'Resultado e tentativas registrados no seu histórico.'}</p>
            <button className="ln-button" onClick={reset}>Refazer</button>
          </article> : !question ? <Empty title="Sem questões de prática">O simulado fica disponível quando o catálogo tem questões de prática publicadas.</Empty> :
          reviewing ? <article className="ln-card ln-question ln-simulation-review"><h2>Conferir respostas</h2>
            <p>{answerCount} de {questions.length} respondidas.</p>
            <ol className="ln-list">{questions.map((item, index) => <li key={item.id} className="ln-editorial-row">
              <strong>Questão {index + 1}</strong><p>{item.prompt}</p>
              <p>{item.options.find(option => option.id === answers[item.id])?.body ?? 'Sem resposta'}</p>
              {!submitted && <button className="ln-link-button" onClick={() => { setPosition(index); setReviewing(false) }}>Voltar à questão {index + 1}</button>}
            </li>)}</ol>
            {error && <Notice kind="error">O envio não foi confirmado. Tente reenviar as mesmas respostas.</Notice>}
            <button className="ln-button" disabled={busy || answerCount !== questions.length} onClick={() => void grade()}>
              {busy ? 'Enviando…' : error ? 'Reenviar respostas' : 'Concluir simulado'}
            </button>
          </article> :
            <article className="ln-card ln-question"><form className="ln-form" onSubmit={event => {
              event.preventDefault()
              if (!answers[question.id]) return
              if (position + 1 < questions.length) setPosition(position + 1)
              else setReviewing(true)
            }}>
              <div className="ln-row"><span className="ln-tag">Questão {position + 1} de {questions.length}</span>
                <span>{answerCount} respondidas</span></div><h2>{question.prompt}</h2>
              <Options choices={question.options} selected={answers[question.id] ?? ''} select={option => setAnswers(current => ({ ...current, [question.id]: option }))} />
              <div className="ln-actions">
                <button type="submit" className="ln-button" disabled={!answers[question.id]}>{position + 1 === questions.length ? 'Conferir respostas' : 'Guardar resposta e avançar'}</button>
                {position > 0 && <button type="button" className="ln-button ln-secondary" onClick={() => setPosition(position - 1)}>Questão anterior</button>}
                {answerCount === questions.length && position + 1 < questions.length && <button type="button" className="ln-link-button" onClick={() => setReviewing(true)}>Conferir todas as respostas</button>}
              </div>
            </form></article>}
          {history.length > 0 && <section className="ln-card ln-section"><h2>Histórico de simulados de prática</h2>
            <ul className="ln-list">{history.map(item => <li key={item.id} className="ln-row">
              <strong>{item.correct_count} de {item.question_count} respostas corretas</strong>
              <time dateTime={item.submitted_at}>{formatDate(item.submitted_at)}</time>
            </li>)}</ul>
          </section>}
        </>
      }}</Status>
  </>
}

function DiagnosticNextSteps({ message, open }: { message: string; open: Props['open'] }) {
  return <section className="ln-card ln-section">
    <Notice kind="success">{message}</Notice>
    <h2>Próximos passos</h2>
    <p>Abra sua trilha para escolher um assunto e reserve um horário no cronograma para estudar.</p>
    <div className="ln-actions">
      <button className="ln-button ln-secondary" onClick={() => open('trilhas')}>Abrir trilhas</button>
      <button className="ln-button ln-secondary" onClick={() => open('cronograma')}>Abrir cronograma</button>
    </div>
  </section>
}

function Diagnosis({ demo, user, routine, open }: Scope) {
  const load = useCallback(() => demo ? Promise.resolve({ id: 'demo-diagnostico', completedAt: null, questions: [{ id: 'demo-reservada', position: 1,
    prompt: 'Em um plano semanal, qual informação ajuda a decidir quais assuntos merecem revisão?', chosen: null,
    options: [{ id: 'option-a', body: 'As dificuldades encontradas nos exercícios.', position: 1 },
      { id: 'option-b', body: 'A cor da capa do caderno.', position: 2 }] }] }) : service.diagnostic(user, routine.mode), [demo, user, routine.mode])
  const result = useResource(load)
  const [choice, setChoice] = useState('')
  const [demoResponse, setDemoResponse] = useState('')
  const [done, setDone] = useState(false)
  const action = useAction(result.refresh)
  return <><Heading title="Diagnóstico inicial">Responda a avaliação atribuída para registrar seu ponto de partida.</Heading>
    {action.error && <Notice kind="error">Não foi possível registrar esta etapa. Atualize e tente novamente.</Notice>}
    {done ? <DiagnosticNextSteps open={open} message={demo ? 'Demonstração concluída.' : 'Diagnóstico concluído. As respostas foram registradas.'} /> :
      <Status resource={result.resource} retry={result.refresh}>{active => {
        if (active?.completedAt) return <DiagnosticNextSteps open={open}
          message={`Diagnóstico concluído em ${formatDate(active.completedAt)}. As respostas foram registradas.`} />
        if (!active || !active.questions.length) return <Empty title="Nenhum diagnóstico disponível">Uma avaliação aparecerá aqui quando for atribuída à sua conta.</Empty>
        const current = active.questions.find(item => !(item.chosen || demoResponse))
        return <article className="ln-card ln-question">{current ?
          <form className="ln-form" onSubmit={event => { event.preventDefault(); void action.run(async () => {
            if (demo) setDemoResponse(choice); else await service.answerDiagnostic(active.id, current.id, choice)
            setChoice('')
          }) }}><span className="ln-tag">Questão {current.position} de {active.questions.length}</span><h2>{current.prompt}</h2>
            <Options choices={current.options} selected={choice} select={setChoice} disabled={action.busy} />
            <button className="ln-button" disabled={!choice || action.busy}>Registrar resposta</button></form> : <>
            <h2>Respostas registradas</h2><button className="ln-button" disabled={action.busy} onClick={() => void action.run(async () => {
              if (!demo) await service.completeDiagnostic(active.id)
              setDone(true)
            })}>Encerrar avaliação</button></>}
        </article>
      }}</Status>}
  </>
}
