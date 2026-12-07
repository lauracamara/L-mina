import { useRef, useState } from 'react'
import { requestAssistant, tutorEnabled } from './assistant-client'
import type { AssistantRequest, Estimate, TutorAnswer } from './assistant-client'
import { TutorReply } from './tutor-reply'
import { Loading, Notice } from './ui'

export function StudyAssistant({ purpose, versionId, questionId }: {
  purpose: AssistantRequest['purpose']; versionId?: string; questionId?: string
}) {
  const [answer, setAnswer] = useState<TutorAnswer>()
  const [estimate, setEstimate] = useState<Estimate>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  if (!tutorEnabled) return null
  return <details className="ln-section ln-assistant">
    <summary>{purpose === 'writing' ? 'Gerar estimativa experimental' : 'Pedir ajuda ao tutor'}</summary>
    <form className="ln-form" onSubmit={async event => {
      event.preventDefault()
      if (sending.current) return
      const fields = new FormData(event.currentTarget)
      sending.current = true
      setBusy(true); setError(''); setAnswer(undefined); setEstimate(undefined)
      try {
        const result = await requestAssistant({
          purpose, versionId, questionId, text: fields.get('text'), allowExternalProcessing: fields.get('consent') === 'on',
        })
        if ('error' in result) setError(result.error)
        else if ('answer' in result) setAnswer(result.answer)
        else setEstimate(result.estimate)
      } finally { sending.current = false; setBusy(false) }
    }}>
      {versionId ? <p>A versão selecionada será enviada ao provedor para uma leitura experimental das competências do ENEM.</p> :
        <label>{purpose === 'study-plan' ? 'Descreva seu objetivo e tempo disponível' : 'Sua dúvida'}
          <textarea name="text" rows={3} maxLength={4000} required /></label>}
      {questionId && <small>O enunciado da questão de prática acompanha a dúvida.</small>}
      <label className="ln-consent"><input name="consent" type="checkbox" required /> Autorizo o envio deste texto ao provedor de IA. Confirme que ele está livre de dados pessoais.</label>
      <button className="ln-button ln-secondary" disabled={busy}>{busy ? 'Consultando…' : 'Enviar ao tutor'}</button>
    </form>
    {busy && <Loading message="Consultando o Tutor…" />}
    {error && <Notice kind="error">{error}</Notice>}
    {answer && <section className="ln-reading ln-section" aria-live="polite">
      <h3>Tutor Lúmina</h3>
      <TutorReply answer={answer} />
    </section>}
    {estimate && <section className="ln-reading ln-section" aria-live="polite"><h3>Estimativa automatizada experimental</h3>
      <p>{estimate.summary}</p><ol className="ln-list">{estimate.competencies.map(item => <li key={item.number}>
        <strong>Competência {item.number}</strong><p>{item.feedback}</p>
      </li>)}</ol>
    </section>}
  </details>
}
