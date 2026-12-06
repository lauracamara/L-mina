import { useCallback, useState } from 'react'
import { readLocal, saveLocal } from './model'
import type { Mode } from './model'
import { client, data, learningSnapshot, library } from './services'
import { learningMastery } from './catalog-support'
import { Empty, Heading, Notice, Status, useAction, useResource } from './ui'

type Path = { id: string; title: string }
type Item = { id: string; path_id: string; topic_id: string; position: number }

export function LearningPaths({ demo, user, mode, openTopic, scheduleTopic }: {
  demo: boolean; user: string; mode: Mode; openTopic: (id: string) => void; scheduleTopic: (id: string) => void
}) {
  const key = `demo:${mode}:paths`
  const [selected, select] = useState('')
  const load = useCallback(async () => {
    const catalog = await library(demo, mode)
    const { evidence } = await learningSnapshot(demo, user, mode)
    const topics = catalog.topics.filter(topic => catalog.lessons.some(lesson => lesson.topic_id === topic.id))
    if (demo) return { ...readLocal(key, { paths: [] as Path[], items: [] as Item[] }), topics, evidence }
    const [paths, items] = await Promise.all([
      client().from('learning_paths').select('id,title').eq('student_id', user).eq('study_mode', mode).order('created_at'),
      client().from('learning_path_items').select('id,path_id,topic_id,position').eq('student_id', user).eq('study_mode', mode).order('position'),
    ])
    return { paths: data<Path[]>(paths), items: data<Item[]>(items), topics, evidence }
  }, [demo, key, mode, user])
  const score = useCallback(async () => demo ? [] : learningMastery(mode), [demo, mode])
  const mastery = useResource(score)
  const state = useResource(load)
  const action = useAction(state.refresh)
  return <><Heading title="Trilhas de aprendizagem">Organize assuntos e acompanhe as evidências da prática.</Heading>
    {action.error && <Notice kind="error">Não foi possível salvar. Atualize a página e confira a trilha antes de tentar novamente.</Notice>}
    <Status resource={state.resource} retry={state.refresh}>{({ paths, items, topics, evidence }) => {
      const path = paths.find(value => value.id === selected) ?? paths[0]
      const steps = items.filter(item => item.path_id === path?.id)
      const urgency = new Map(evidence.topics.map(([id, item]) => [id, item.pending]))
      const available = topics.filter(topic => !steps.some(item => item.topic_id === topic.id))
        .sort((a, b) => (urgency.get(b.id) ?? 0) - (urgency.get(a.id) ?? 0))
      return <div className="ln-grid">
        <section className="ln-card"><h2>Minhas trilhas</h2>
          <form className="ln-form" onSubmit={event => {
            event.preventDefault()
            const title = String(new FormData(event.currentTarget).get('title')).trim()
            if (!title) return
            void action.run(async () => {
              const id = crypto.randomUUID()
              if (demo) saveLocal(key, { paths: [...paths, { id, title }], items })
              else data(await client().from('learning_paths').insert({ id, student_id: user, study_mode: mode, title }))
              select(id)
            })
          }}>
            <label>Nome da trilha<input name="title" required maxLength={100} /></label>
            <button className="ln-button" disabled={action.busy}>Criar trilha</button>
          </form>
          {paths.length > 0 && <ul className="ln-list ln-spaced">{paths.map(entry => <li key={entry.id}>
            <button className="ln-link-button" aria-current={entry.id === path?.id ? 'true' : undefined} onClick={() => select(entry.id)}>{entry.title}</button>
          </li>)}</ul>}
        </section>
        {path ? <section className="ln-card"><h2>{path.title}</h2><p>Os assuntos com mais questões pendentes aparecem primeiro ao adicionar uma etapa.</p>
          <ol className="ln-list">{steps.map(step => {
            const name = topics.find(topic => topic.id === step.topic_id)?.name
            const result = evidence.topics.find(([id]) => id === step.topic_id)?.[1]
            return <li className="ln-editorial-row" key={step.id}>
              <strong>{name ?? 'Material indisponível'}</strong>
              <p>{result ? `${result.recentCorrect} de ${result.seen} com último acerto · ${result.pending} para revisar` : 'Sem tentativas registradas para este assunto.'}</p>
              {!demo && <Status resource={mastery.resource} retry={mastery.refresh}>{rows => {
                const scores = rows.filter(row => row.topic_id === step.topic_id)
                return scores.length ? <ul className="ln-list">{scores.map(row => <li key={row.learning_level}>
                  { { basic: 'Básico', intermediate: 'Intermediário', advanced: 'Avançado', exam: 'Nível de prova' }[row.learning_level] ?? row.learning_level }
                  {' · '}{row.demonstrated ? 'Domínio demonstrado' : 'Domínio em desenvolvimento'}
                  {' · Revisão em '}<time dateTime={row.review_due}>{new Date(`${row.review_due}T12:00:00`).toLocaleDateString('pt-BR')}</time>
                </li>)}</ul> : <p>Sem avaliação de domínio registrada. Ela depende de evidências e de uma regra pedagógica ativa.</p>
              }}</Status>}
              {name && <button className="ln-link-button" onClick={() => openTopic(step.topic_id)}>Ver materiais do assunto</button>}
              {name && <button className="ln-link-button" onClick={() => scheduleTopic(step.topic_id)}>Agendar revisão</button>}
            </li>
          })}</ol>
          {available.length > 0 ? <form className="ln-form" onSubmit={event => {
            event.preventDefault()
            const topicId = String(new FormData(event.currentTarget).get('topic'))
            if (!available.some(topic => topic.id === topicId)) return
            void action.run(async () => {
              const item = { id: crypto.randomUUID(), path_id: path.id, topic_id: topicId, position: (steps.at(-1)?.position ?? 0) + 1 }
              if (demo) saveLocal(key, { paths, items: [...items, item] })
              else data(await client().from('learning_path_items').insert({ ...item, student_id: user }))
            })
          }}>
            <label>Assunto<select name="topic" required defaultValue=""><option value="">Selecione</option>
              {available.map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label>
            <button className="ln-button ln-secondary" disabled={action.busy}>Adicionar assunto</button>
          </form> : <p>{steps.length ? 'Todos os assuntos disponíveis foram adicionados.' : 'Os assuntos aparecem quando há materiais publicados nesta modalidade.'}</p>}
        </section> : <Empty title="Monte sua trilha">Dê um nome à trilha e adicione assuntos da biblioteca.</Empty>}
      </div>
    }}</Status>
  </>
}
