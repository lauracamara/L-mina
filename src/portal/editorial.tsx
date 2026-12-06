import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { demoNoticeDrafts, editorialAction, editorialLabels, editorialNext, saveDemoNotices } from './editorialModel'
import type { EditorialContent, NoticeDraft } from './editorialModel'
import { advanceEditorial, editorialCatalog, writeDraft } from './services'
import { Empty, Heading, Notice, Status, useAction, useResource } from './ui'
import { DiagnosticAssignment, NewQuestion, QuestionAnswers, TaxonomyEditor } from './admin-tools'
import { essayThemes, examNotices, saveEssayTheme, saveNotice, setNoticeTopic } from './catalog-support'
import type { EssayTheme } from './catalog-support'

export function Editorial({ demo }: { demo: boolean }) {
  const load = useCallback(() => editorialCatalog(demo), [demo])
  const result = useResource(load)
  const action = useAction(result.refresh)
  const [editing, setEditing] = useState<EditorialContent | null | undefined>()
  const [newQuestion, setNewQuestion] = useState(false)
  const [questionId, setQuestionId] = useState('')
  return <><Heading title="Administração">Acompanhe rascunhos, revisão e publicação do catálogo.</Heading>
    {demo && <Notice>Área editorial demonstrativa. As alterações ficam neste navegador.</Notice>}
    {action.error && <Notice kind="error">A operação foi recusada. Confira o estado e os requisitos de revisão do item.</Notice>}
    <Status resource={result.resource} retry={result.refresh}>{catalog => !catalog ?
      <Empty title="Área restrita">O acesso editorial exige uma conta administrativa no Staging.</Empty> : <>
        <section className="ln-metrics" aria-label="Catálogo editorial carregado">
          <div className="ln-card"><span>Conteúdos listados</span><strong>{catalog.content.length}</strong></div>
          <div className="ln-card"><span>Questões listadas</span><strong>{catalog.questions.length}</strong></div>
          <div className="ln-card"><span>Assuntos disponíveis</span><strong>{catalog.topics.length}</strong></div>
        </section>
        <div className="ln-grid">
          <section className="ln-card ln-editorial">
            <div className="ln-row"><h2>Conteúdos</h2><button className="ln-button ln-secondary" onClick={() => setEditing(null)}>Nova aula</button></div>
            {catalog.content.length ? <ul className="ln-list">{catalog.content.map(item => <li key={item.id} className="ln-editorial-row">
              <div className="ln-row"><strong>{item.title}</strong><span className="ln-tag">{editorialLabels[item.status]}</span></div>
              <div className="ln-actions">
                {item.status === 'draft' && <button className="ln-link-button" disabled={action.busy} onClick={() => setEditing(item)}>Editar rascunho</button>}
                <button className="ln-link-button" disabled={action.busy} onClick={() => void action.run(() => advanceEditorial(demo, 'contents', item.id, item.status))}>{editorialAction[item.status]}</button>
              </div>
            </li>)}</ul> : <p>Crie um rascunho para começar a organizar o catálogo.</p>}
          </section>
          <section className="ln-card ln-editorial">
            <div className="ln-row"><h2>Questões</h2>{!demo && <button className="ln-button ln-secondary" type="button"
              aria-expanded={newQuestion} onClick={() => setNewQuestion(!newQuestion)}>Nova questão</button>}</div>
            {!demo && newQuestion && <NewQuestion topics={catalog.topics} saved={id => {
              setQuestionId(id); setNewQuestion(false); result.refresh()
            }} />}
            {catalog.questions.length ? <ul className="ln-list">{catalog.questions.map(item => <li className="ln-editorial-row" key={item.id}>
              <strong>{item.prompt}</strong>
              <p>{item.purpose === 'practice' ? 'Prática' : 'Diagnóstico'} · {editorialLabels[item.status]}</p>
              <div className="ln-actions"><button className="ln-link-button" onClick={() => setQuestionId(item.id)}>Alternativas e gabarito</button>
                <button className="ln-link-button" disabled={action.busy} onClick={() => void action.run(() => advanceEditorial(false, 'questions', item.id, item.status))}>{editorialAction[item.status]}</button></div>
            </li>)}</ul> : <p>{demo ? 'As questões demonstrativas continuam disponíveis na área de prática.' : 'Ainda não há questões cadastradas.'}</p>}
          </section>
        </div>
        {!demo && catalog.questions.filter(question => question.id === questionId).map(question =>
          <QuestionAnswers key={question.id} id={question.id} prompt={question.prompt} editable={question.status === 'draft'} />)}
        {!demo && <TaxonomyEditor reload={result.refresh} />}
        {!demo && <DiagnosticAssignment questions={catalog.questions.filter(item => item.purpose === 'diagnostic' && item.status === 'published')} />}
        {editing !== undefined && <section className="ln-card ln-section">
          <h2>{editing ? 'Editar rascunho' : 'Nova aula'}</h2>
          <form className="ln-form" key={editing?.id ?? 'novo'} onSubmit={event => {
            event.preventDefault()
            const fields = new FormData(event.currentTarget)
            void action.run(async () => {
              const title = String(fields.get('title')).trim(), body = String(fields.get('body')).trim()
              if (!title || !body) throw new Error('Campos vazios.')
              await writeDraft(demo, { title, body, topic_id: String(fields.get('topic')),
                study_mode: fields.get('mode') === 'concursos' ? 'concursos' : 'enem', learning_level: String(fields.get('level')) }, editing?.id)
              setEditing(undefined)
            })
          }}>
            <label>Título<input name="title" maxLength={120} required defaultValue={editing?.title} /></label>
            <div className="ln-fields">
              <label>Assunto<select name="topic" required defaultValue={editing?.topic_id ?? ''}><option value="">Selecione</option>
                {catalog.topics.map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label>
              <label>Modalidade<select name="mode" defaultValue={editing?.study_mode ?? 'enem'}><option value="enem">ENEM</option><option value="concursos">Concursos</option></select></label>
              <label>Nível<select name="level" defaultValue={editing?.learning_level ?? 'basic'}><option value="basic">Básico</option><option value="intermediate">Intermediário</option><option value="advanced">Avançado</option><option value="exam">Nível de prova</option></select></label>
            </div>
            <label>Corpo da aula<textarea name="body" rows={8} maxLength={30000} required defaultValue={editing?.body ?? ''} /></label>
            {!catalog.topics.length && <Notice>Cadastre um assunto no catálogo para criar materiais.</Notice>}
            <div className="ln-actions"><button className="ln-button" disabled={action.busy || !catalog.topics.length}>Salvar rascunho</button>
              <button className="ln-button ln-secondary" type="button" onClick={() => setEditing(undefined)}>Cancelar</button></div>
          </form>
        </section>}
        <NoticeEditor demo={demo} topics={catalog.topics} />
        {!demo && <ThemeEditor />}
      </>}
    </Status>
  </>
}

type ManagedNotice = NoticeDraft & { topicIds?: string[] }

function ThemeEditor() {
  const load = useCallback(() => essayThemes(), [])
  const result = useResource(load)
  const action = useAction(result.refresh)
  const [editing, edit] = useState<EssayTheme | null | undefined>()
  return <section className="ln-card ln-section"><div className="ln-row"><h2>Temas de redação</h2>
    <button className="ln-button ln-secondary" onClick={() => edit(null)}>Novo tema</button></div>
    {action.error && <Notice kind="error">Confira os campos e a etapa de revisão antes de salvar.</Notice>}
    <Status resource={result.resource} retry={result.refresh}>{themes => <ul className="ln-list">
      {themes.map(theme => <li className="ln-editorial-row" key={theme.id}><div className="ln-row">
        <strong>{theme.title}</strong><span className="ln-tag">{editorialLabels[theme.status]}</span></div>
        <div className="ln-actions">
          {theme.status === 'draft' && <button className="ln-link-button" onClick={() => edit(theme)}>Editar tema</button>}
          <button className="ln-link-button" disabled={action.busy} onClick={() => void action.run(() =>
            advanceEditorial(false, 'essay_themes', theme.id, theme.status))}>{editorialAction[theme.status]}</button>
        </div>
      </li>)}
    </ul>}</Status>
    {editing !== undefined && <form className="ln-form" key={editing?.id ?? 'new'} onSubmit={event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const title = String(fields.get('title') ?? '').trim(), guidance = String(fields.get('guidance') ?? '').trim()
      const study_mode = fields.get('mode') === 'concursos' ? 'concursos' : 'enem'
      if (title && guidance) void action.run(async () => {
        await saveEssayTheme({ title, guidance, study_mode }, editing?.id)
        edit(undefined)
      })
    }}>
      <label>Tema<input name="title" defaultValue={editing?.title} maxLength={200} required /></label>
      <label>Orientação<textarea name="guidance" defaultValue={editing?.guidance} maxLength={2000} required rows={3} /></label>
      <label>Modalidade<select name="mode" defaultValue={editing?.study_mode ?? 'enem'}><option value="enem">ENEM</option><option value="concursos">Concursos</option></select></label>
      <div className="ln-actions"><button className="ln-button" disabled={action.busy}>Salvar tema</button>
        <button type="button" className="ln-button ln-secondary" onClick={() => edit(undefined)}>Cancelar</button></div>
    </form>}
  </section>
}

function NoticeEditor({ demo, topics }: { demo: boolean; topics: { id: string; name: string }[] }) {
  const load = useCallback(async (): Promise<ManagedNotice[]> => demo ? demoNoticeDrafts() : examNotices(true), [demo])
  const result = useResource(load)
  const action = useAction(result.refresh)
  const [editing, setEditing] = useState<NoticeDraft | null | undefined>()
  const [failed, setFailed] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>, drafts: ManagedNotice[]) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const value = (name: string) => String(fields.get(name) ?? '').trim()
    const draft: NoticeDraft = { id: editing?.id ?? crypto.randomUUID(), status: 'draft', title: value('title'),
      institution: value('institution'), board: value('board'), position: value('position'), subjects: value('subjects'), summary: value('summary') }
    if (![draft.title, draft.institution, draft.board, draft.position, draft.summary].every(Boolean) ||
      (demo && !draft.subjects)) { setFailed(true); return }
    setFailed(false)
    void action.run(async () => {
      if (demo) saveDemoNotices(editing ? drafts.map(item => item.id === editing.id ? draft : item) : [draft, ...drafts])
      else await saveNotice(draft, Boolean(editing))
      setEditing(undefined)
    })
  }
  return <section className="ln-card ln-section"><div className="ln-row"><h2>{demo ? 'Editais fictícios' : 'Editais'}</h2><button className="ln-button ln-secondary" onClick={() => setEditing(null)}>Novo edital</button></div>
    {demo && <p>Os itens publicados aparecem no catálogo desta demonstração.</p>}
    {(failed || action.error) && <Notice kind="error">Confira os campos e o estado editorial antes de salvar.</Notice>}
    <Status resource={result.resource} retry={result.refresh}>{drafts => <>
    {drafts.length > 0 && <ul className="ln-list">{drafts.map(item => <li className="ln-editorial-row" key={item.id}>
      <div className="ln-row"><strong>{item.title}</strong><span className="ln-tag">{editorialLabels[item.status]}</span></div>
      <div className="ln-actions">{item.status === 'draft' && <button className="ln-link-button" onClick={() => setEditing(item)}>Editar edital</button>}
        <button className="ln-link-button" disabled={action.busy} onClick={() => void action.run(async () => {
          if (demo) saveDemoNotices(drafts.map(draft => draft.id === item.id ? { ...draft, status: editorialNext[item.status] } : draft))
          else await advanceEditorial(false, 'exam_notices', item.id, item.status)
        })}>{editorialAction[item.status]}</button>
      </div>
      {!demo && item.status === 'draft' && <details><summary>Vincular assuntos e materiais</summary>
        <ul className="ln-list">{item.topicIds?.map(id => <li key={id}>{topics.find(topic => topic.id === id)?.name ?? 'Assunto cadastrado'}
          {' '}<button className="ln-link-button" disabled={action.busy} onClick={() => void action.run(() => setNoticeTopic(item.id, id, true))}>Remover vínculo</button></li>)}</ul>
        <form className="ln-form" onSubmit={event => {
          event.preventDefault()
          const id = String(new FormData(event.currentTarget).get('topic') ?? '')
          if (id) void action.run(() => setNoticeTopic(item.id, id, false))
        }}>
          <label>Assunto<select name="topic" required defaultValue=""><option value="">Selecione</option>
            {topics.filter(topic => !item.topicIds?.includes(topic.id)).map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label>
          <button className="ln-button ln-secondary" disabled={action.busy || !topics.length}>Vincular assunto</button>
        </form>
      </details>}
    </li>)}</ul>}
    {editing !== undefined && <form className="ln-form" key={editing?.id ?? 'novo'} onSubmit={event => submit(event, drafts)}>
      <label>Título<input name="title" maxLength={120} defaultValue={editing?.title} required /></label>
      <div className="ln-fields">{(['institution', 'board', 'position'] as const).map((field, i) => <label key={field}>{['Instituição', 'Banca', 'Cargo'][i]}
        <input name={field} maxLength={100} defaultValue={editing?.[field]} required /></label>)}</div>
      {demo && <label>Disciplinas<input name="subjects" maxLength={180} defaultValue={editing?.subjects} required /></label>}
      <label>Resumo<textarea name="summary" rows={3} maxLength={500} defaultValue={editing?.summary} required /></label>
      <div className="ln-actions"><button className="ln-button">Salvar edital</button><button type="button" className="ln-button ln-secondary" onClick={() => setEditing(undefined)}>Cancelar</button></div>
    </form>}</>}</Status>
  </section>
}

export function Notices({ demo, openTopic }: { demo: boolean; openTopic: (id: string) => void }) {
  const [search, setSearch] = useState('')
  const starter: NoticeDraft = {
    id: 'exemplo-edital', title: 'Assistente de gestão e atendimento', institution: 'Instituto Municipal Horizonte',
    board: 'Comissão Horizonte', position: 'Assistente administrativo', subjects: 'Língua Portuguesa, Matemática e Administração Pública',
    summary: 'Exemplo para organizar a leitura de um edital, identificar disciplinas e montar um plano de estudo.', status: 'published',
  }
  const load = useCallback(async (): Promise<ManagedNotice[]> => demo ? [starter, ...demoNoticeDrafts().filter(item => item.status === 'published')] : examNotices(), [demo])
  const result = useResource(load)
  return <><Heading title="Editais">Consulte instituição, banca, cargo e disciplinas.</Heading>
    <div className="ln-filter"><label>Buscar edital<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label></div>
    <Status resource={result.resource} retry={result.refresh}>{all => {
      const list = all.filter(item => [item.title, item.institution, item.board, item.position, item.subjects].join(' ')
        .toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')))
      return list.length ? <div className="ln-grid">{list.map(item => <article key={item.id} className="ln-card ln-notice-card">
        {demo && <span className="ln-tag">Edital fictício</span>}<h2>{item.title}</h2>
        <dl><dt>Instituição</dt><dd>{item.institution}</dd><dt>Banca</dt><dd>{item.board}</dd><dt>Cargo</dt><dd>{item.position}</dd><dt>Disciplinas</dt><dd>{item.subjects || 'Sem disciplinas vinculadas'}</dd></dl>
        <p>{item.summary}</p>
        {item.topicIds?.length === 1 && <button className="ln-link-button" onClick={() => openTopic(item.topicIds![0])}>Ver material do assunto</button>}
      </article>)}</div> : <Empty title="Nenhum edital encontrado">Ajuste a busca ou consulte novamente após a próxima publicação.</Empty>
    }}</Status>
  </>
}
