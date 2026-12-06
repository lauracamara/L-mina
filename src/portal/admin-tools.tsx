import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import type { Choice, Mode } from './model'
import { client, data } from './services'
import { Notice, Status, useAction, useResource } from './ui'

type Taxonomy = { id: string; name: string }

const value = (fields: FormData, key: string) => String(fields.get(key) ?? '').trim()

export function DiagnosticAssignment({ questions }: { questions: { id: string; prompt: string; study_mode: Mode }[] }) {
  const [mode, setMode] = useState<Mode>('enem')
  const [assigned, setAssigned] = useState(false)
  const action = useAction(() => setAssigned(true))
  const eligible = questions.filter(item => item.study_mode === mode)
  return <section className="ln-card ln-section"><h2>Atribuir diagnóstico inicial</h2>
    <p>Use o identificador de um perfil conhecido e as questões de diagnóstico publicadas.</p>
    <form className="ln-form" onSubmit={event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const p_questions = fields.getAll('question').map(String)
      setAssigned(false)
      if (p_questions.length) void action.run(async () => {
        data(await client().rpc('assign_initial_diagnostic', { p_student: value(fields, 'student'), p_mode: mode, p_questions }))
      })
    }}>
      <label>Identificador do estudante<input name="student" required pattern="[0-9a-fA-F\-]{36}" maxLength={36} /></label>
      <label>Modalidade<select value={mode} onChange={event => setMode(event.target.value === 'concursos' ? 'concursos' : 'enem')}>
        <option value="enem">ENEM</option><option value="concursos">Concursos</option>
      </select></label>
      {eligible.length > 0 ? <fieldset className="ln-options"><legend>Questões reservadas</legend>
        {eligible.map(item => <label className="ln-consent" key={item.id}><input type="checkbox" name="question" value={item.id} />{item.prompt}</label>)}
      </fieldset> : <p>Publique questões reservadas nesta modalidade para atribuir a avaliação.</p>}
      <button className="ln-button ln-secondary" disabled={action.busy || !eligible.length}>Atribuir diagnóstico</button>
    </form>
    {assigned && <Notice kind="success">Diagnóstico atribuído ao perfil informado.</Notice>}
    {action.error && <Notice kind="error">Não foi possível atribuir. Confira o perfil, as questões selecionadas e avaliações em andamento.</Notice>}
  </section>
}

export function TaxonomyEditor({ reload }: { reload: () => void }) {
  const load = useCallback(async () => {
    const [subjects, topics] = await Promise.all([
      client().from('subjects').select('id,name,is_active').order('name'),
      client().from('topics').select('id,name,subject_id').order('name'),
    ])
    return { subjects: data<(Taxonomy & { is_active: boolean })[]>(subjects), topics: data<(Taxonomy & { subject_id: string })[]>(topics) }
  }, [])
  const result = useResource(load)
  const action = useAction(reload)
  function save(event: FormEvent<HTMLFormElement>, table: 'subjects' | 'topics') {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = value(fields, 'name'), id = value(fields, 'id')
    if (!name) return
    void action.run(async () => {
      const payload = table === 'topics' ? { name, subject_id: value(fields, 'subject') } : { name }
      const collection = client().from(table)
      data(await (id ? collection.update(payload).eq('id', id) : collection.insert({ ...payload, slug: crypto.randomUUID() })).select('id').single())
    })
  }
  return <section className="ln-card ln-section"><h2>Disciplinas e assuntos</h2>
    {action.error && <Notice kind="error">O banco recusou a alteração no catálogo.</Notice>}
    <Status resource={result.resource} retry={result.refresh}>{({ subjects, topics }) => <div className="ln-grid">
      <form className="ln-form" onSubmit={event => save(event, 'subjects')}>
        <label>Disciplina<select name="id"><option value="">Nova disciplina</option>
          {subjects.map(item => <option key={item.id} value={item.id}>{item.name}{item.is_active ? '' : ' (inativa)'}</option>)}</select></label>
        <label>Nome da disciplina<input name="name" required maxLength={100} /></label>
        <button className="ln-button ln-secondary" disabled={action.busy}>Salvar disciplina</button>
      </form>
      <form className="ln-form" onSubmit={event => save(event, 'topics')}>
        <label>Assunto<select name="id"><option value="">Novo assunto</option>
          {topics.map(item => <option key={item.id} value={item.id}>{item.name} · {subjects.find(subject => subject.id === item.subject_id)?.name}</option>)}</select></label>
        <label>Disciplina do assunto<select name="subject" required defaultValue=""><option value="">Selecione</option>
          {subjects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Nome do assunto<input name="name" required maxLength={100} /></label>
        <button className="ln-button ln-secondary" disabled={action.busy || !subjects.length}>Salvar assunto</button>
      </form>
    </div>}</Status>
  </section>
}

export function NewQuestion({ topics, saved }: { topics: Taxonomy[]; saved: (id: string) => void }) {
  const action = useAction()
  return <form className="ln-form" onSubmit={event => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const prompt = value(fields, 'prompt')
    if (!prompt) return
    void action.run(async () => {
      const row = data<{ id: string }>(await client().from('questions').insert({
        prompt, topic_id: value(fields, 'topic'), study_mode: value(fields, 'mode'), purpose: value(fields, 'purpose'),
        learning_level: value(fields, 'level'), difficulty_label: value(fields, 'difficulty') || null,
      }).select('id').single())
      saved(row.id)
    })
  }}>
    {action.error && <Notice kind="error">Não foi possível criar o rascunho da questão.</Notice>}
    <label>Enunciado<textarea name="prompt" required maxLength={8000} rows={4} /></label>
    <div className="ln-fields">
      <label>Assunto<select name="topic" required defaultValue=""><option value="">Selecione</option>
        {topics.map(topic => <option value={topic.id} key={topic.id}>{topic.name}</option>)}</select></label>
      <label>Modalidade<select name="mode"><option value="enem">ENEM</option><option value="concursos">Concursos</option></select></label>
      <label>Finalidade<select name="purpose"><option value="practice">Prática</option><option value="diagnostic">Diagnóstico reservado</option></select></label>
      <label>Nível<select name="level"><option value="basic">Básico</option><option value="intermediate">Intermediário</option>
        <option value="advanced">Avançado</option><option value="exam">Nível de prova</option></select></label>
    </div>
    <label>Dificuldade<input name="difficulty" maxLength={80} /></label>
    <button className="ln-button ln-secondary" disabled={action.busy || !topics.length}>Criar questão em rascunho</button>
  </form>
}

type Key = { correct_option_id: string; explanation: string | null }

export function QuestionAnswers({ id, prompt, editable }: { id: string; prompt: string; editable: boolean }) {
  const [editing, edit] = useState<Choice>()
  const load = useCallback(async () => {
    const [choices, key] = await Promise.all([
      client().from('question_options').select('id,body,position').eq('question_id', id).order('position'),
      client().from('question_answer_keys').select('correct_option_id,explanation').eq('question_id', id).maybeSingle(),
    ])
    return { choices: data<Choice[]>(choices), key: data<Key | null>(key) }
  }, [id])
  const result = useResource(load)
  const action = useAction(result.refresh)
  return <section className="ln-card ln-section"><h2>Alternativas e gabarito</h2><p>{prompt}</p>
    {action.error && <Notice kind="error">A alteração foi recusada. Confira a revisão e o estado da questão.</Notice>}
    <Status resource={result.resource} retry={result.refresh}>{({ choices, key }) => <>
      <ol className="ln-list">{choices.map(choice => <li className="ln-editorial-row" key={choice.id}>
        {choice.body} {choice.id === key?.correct_option_id && <span className="ln-tag">Correta</span>}
        {editable && <button className="ln-link-button" onClick={() => edit(choice)}>Editar alternativa</button>}
      </li>)}</ol>
      {editable && <form className="ln-form" key={editing?.id ?? 'new'} onSubmit={event => {
        event.preventDefault()
        const body = value(new FormData(event.currentTarget), 'body')
        if (!body) return
        void action.run(async () => {
          const table = client().from('question_options')
          data(await (editing ? table.update({ body }).eq('id', editing.id).eq('question_id', id)
            : table.insert({ question_id: id, body, position: (choices.at(-1)?.position ?? 0) + 1 })).select('id').single())
          edit(undefined)
        })
      }}>
        <label>{editing ? 'Editar alternativa' : 'Nova alternativa'}<input name="body" defaultValue={editing?.body} required maxLength={2000} /></label>
        <button className="ln-button ln-secondary" disabled={action.busy}>Salvar alternativa</button>
      </form>}
      {editable && choices.length > 0 ? <form className="ln-form ln-section" onSubmit={event => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const explanation = value(fields, 'explanation')
        if (!explanation) return
        void action.run(async () => {
          data(await client().from('question_answer_keys').upsert({
            question_id: id, correct_option_id: value(fields, 'correct'), explanation,
          }).select('question_id').single())
        })
      }}>
        <label>Alternativa correta<select name="correct" defaultValue={key?.correct_option_id ?? ''} required>
          <option value="">Selecione</option>{choices.map(choice => <option key={choice.id} value={choice.id}>{choice.body}</option>)}</select></label>
        <label>Explicação<textarea name="explanation" defaultValue={key?.explanation ?? ''} rows={4} required maxLength={8000} /></label>
        <button className="ln-button" disabled={action.busy}>Salvar gabarito</button>
      </form> : key?.explanation && <p>{key.explanation}</p>}
    </>}</Status>
  </section>
}
