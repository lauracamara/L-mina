import { useCallback, useState } from 'react'
import { formatDate } from './model'
import type { Essay, EssayVersion, Mode } from './model'
import { createEssay, essays, saveEssayVersion } from './services'
import { essayAssessment, essayThemes, submitEssayVersion } from './catalog-support'
import { StudyAssistant } from './assist'
import { Empty, Heading, Notice, Status, useAction, useResource } from './ui'

function wordCount(value: string) {
  return value.trim().match(/\S+/g)?.length ?? 0
}

const prompts = {
  enem: [
    { theme: 'O acesso à leitura nas cidades brasileiras', question: 'Quais barreiras dificultam o acesso a bibliotecas e como as iniciativas locais podem enfrentá-las?' },
    { theme: 'Acessibilidade nos deslocamentos urbanos', question: 'Como o desenho dos espaços públicos interfere no direito de circular pela cidade?' },
  ],
  concursos: [
    { theme: 'Acesso a serviços públicos digitais', question: 'Como ampliar a oferta digital preservando o atendimento de quem enfrenta barreiras de acesso?' },
    { theme: 'Clareza na comunicação da administração pública', question: 'Que práticas tornam avisos e orientações mais compreensíveis para a população?' },
  ],
} satisfies Record<Mode, { theme: string; question: string }[]>

export function WritingLab({ demo, user, mode }: { demo: boolean; user: string; mode: Mode }) {
  const load = useCallback(() => essays(demo, user), [demo, user])
  const result = useResource(load)
  const action = useAction(result.refresh)
  const [selected, select] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [theme, setTheme] = useState('')
  const loadPrompts = useCallback(async () => demo ? prompts[mode] : (await essayThemes(mode))
    .map(item => ({ theme: item.title, question: item.guidance })), [demo, mode])
  const availablePrompts = useResource(loadPrompts)

  return <><Heading title="Laboratório de redação">Escreva, revise e compare suas versões.</Heading>
    {action.error && <Notice kind="error">Não foi possível salvar. Confira o texto e tente novamente.</Notice>}
    <Status resource={result.resource} retry={result.refresh}>{({ records, versions }) => {
      const essay = records.find(record => record.id === selected)
      const history = versions.filter(version => version.essay_id === selected).sort((a, b) => b.version_number - a.version_number)
      return <div className="ln-grid ln-editor">
        <section className="ln-card"><h2>Minhas redações</h2>
          <form className="ln-form" onSubmit={event => {
            event.preventDefault()
            const fields = new FormData(event.currentTarget)
            const title = String(fields.get('title')).trim()
            if (title) void action.run(async () => {
              select(await createEssay(demo, user, title, theme.trim()))
              setTheme('')
            })
          }}>
            <label>Título<input name="title" required maxLength={100} /></label>
            <label>Tema<input name="theme" maxLength={200} value={theme} onChange={event => setTheme(event.target.value)} /></label>
            <button className="ln-button ln-secondary" disabled={action.busy}>Criar redação</button>
          </form>
          <details className="ln-section ln-writing"><summary>Temas para praticar</summary>
            <Status resource={availablePrompts.resource} retry={availablePrompts.refresh}>{items =>
            items.length ? <ul className="ln-list">{items.map(prompt => <li key={prompt.theme} className="ln-editorial-row">
              <strong>{prompt.theme}</strong><p>{prompt.question}</p>
              <button className="ln-link-button" type="button" aria-pressed={theme === prompt.theme}
                onClick={() => setTheme(prompt.theme)}>Usar tema</button>
            </li>)}</ul> : <p>Os temas aparecem após a publicação. Você pode digitar um tema próprio.</p>}</Status>
          </details>
          <ul className="ln-list ln-spaced">{records.map(item => <li key={item.id}>
            <button className="ln-link-button" aria-current={item.id === selected ? 'true' : undefined} onClick={() => select(item.id)}>{item.title}</button>
          </li>)}</ul>
        </section>
        {essay ? <RevisionEditor key={essay.id} essay={essay} history={history} busy={action.busy} demo={demo}
          draft={drafts[essay.id] ?? history[0]?.body ?? ''}
          onDraft={body => setDrafts(current => ({ ...current, [essay.id]: body }))}
          onSave={body => void action.run(() => saveEssayVersion(demo, essay.id, (history[0]?.version_number ?? 0) + 1, body))}
        /> : <Empty title="Pronta para escrever?">Crie uma redação ou selecione um texto para abrir o editor.</Empty>}
      </div>
    }}</Status>
  </>
}

function RevisionEditor({ essay, history, draft, busy, demo, onDraft, onSave }: {
  essay: Essay; history: EssayVersion[]; draft: string; busy: boolean; demo: boolean
  onDraft: (body: string) => void; onSave: (body: string) => void
}) {
  const [comparison, compare] = useState('')
  const previous = history.find(version => version.id === comparison)
  const paragraphs = draft.trim().split(/\n\s*\n/).filter(part => part.trim())
  return <section className="ln-card ln-writing"><h2>{essay.title}</h2>{essay.theme && <p>{essay.theme}</p>}
    <form className="ln-form" onSubmit={event => { event.preventDefault(); if (draft.trim()) onSave(draft.trim()) }}>
      <label>Texto da próxima versão<textarea rows={12} required value={draft} onChange={event => onDraft(event.target.value)} /></label>
      <p className="ln-writing-count">{wordCount(draft)} {wordCount(draft) === 1 ? 'palavra' : 'palavras'} · {paragraphs.length} {paragraphs.length === 1 ? 'parágrafo' : 'parágrafos'}</p>
      <button className="ln-button" disabled={busy || !draft.trim() || draft.trim() === history[0]?.body}>Salvar nova versão</button>
    </form>
    <details className="ln-section"><summary>Roteiro de revisão</summary>
      <ul><li>A tese responde ao recorte do tema?</li><li>Cada parágrafo desenvolve uma ideia sustentada por evidências?</li>
        <li>A conclusão retoma a tese e fecha o raciocínio?</li></ul>
    </details>
    {history.length > 0 && <div className="ln-form ln-section"><label>Comparar com uma versão salva
      <select value={comparison} onChange={event => compare(event.target.value)}><option value="">Escolha uma versão</option>
        {history.map(version => <option key={version.id} value={version.id}>Versão {version.version_number}</option>)}</select></label>
      {previous && <div className="ln-grid ln-comparison">
        <div className="ln-reading"><h3>Versão {previous.version_number} salva</h3><p>{previous.body}</p></div>
        <div className="ln-reading"><h3>Texto atual</h3><p>{draft || 'Rascunho vazio'}</p></div>
      </div>}
    </div>}
    {!demo && history.length > 0 && <AssessmentHistory key={(previous ?? history[0]).id} version={previous ?? history[0]} />}
  </section>
}

function AssessmentHistory({ version }: { version: EssayVersion }) {
  const load = useCallback(() => essayAssessment(version.id), [version.id])
  const result = useResource(load)
  const action = useAction(result.refresh)
  return <section className="ln-section"><h3>Avaliação da versão {version.version_number}</h3>
    <StudyAssistant purpose="writing" versionId={version.id} />
    {action.error && <Notice kind="error">Não foi possível registrar o envio. Confira o estado da versão e tente novamente.</Notice>}
    <Status resource={result.resource} retry={result.refresh}>{({ submission, history, feedback }) => <>
      {submission ? <p>Envio registrado em {formatDate(submission.submitted_at)}.</p> :
        <button className="ln-button ln-secondary" disabled={action.busy} onClick={() => void action.run(() => submitEssayVersion(version.id))}>Enviar versão para avaliação</button>}
      {history.length ? <ul className="ln-list">{history.map(review => <li key={review.id} className="ln-editorial-row">
        <h4>{review.review_type === 'administrative' ? 'Avaliação humana' : 'Estimativa automatizada'}</h4>
        <time dateTime={review.created_at}>{formatDate(review.created_at)}</time>
        {review.overall_feedback && <p>{review.overall_feedback}</p>}
        <ol className="ln-list">{feedback.filter(item => item.review_id === review.id).map(item => <li key={item.competency}>
          <strong>Competência {item.competency}</strong><p>{item.feedback}</p></li>)}</ol>
      </li>)}</ul> : <p>{submission ? 'O retorno aparecerá aqui quando houver uma avaliação disponível.' : 'A avaliação depende de um serviço autorizado.'}</p>}
    </>}</Status>
  </section>
}
