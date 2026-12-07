import { lazy, Suspense, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Notice } from './ui'

const TutorMarkdown = lazy(async () => ({ default: (await import('./tutor-markdown')).TutorMarkdown }))

type Estimate = { summary: string; competencies: { number: number; feedback: string }[] }

export function StudyAssistant({ purpose, versionId, questionId }: {
  purpose: 'tutor' | 'explanation' | 'practice' | 'study-plan' | 'writing'; versionId?: string; questionId?: string
}) {
  const [answer, setAnswer] = useState<{ text: string; truncated?: boolean }>()
  const [estimate, setEstimate] = useState<Estimate>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (import.meta.env.VITE_STAGING_AI_READY !== 'true' || !supabase) return null
  const auth = supabase.auth
  return <details className="ln-section ln-assistant">
    <summary>{purpose === 'writing' ? 'Gerar estimativa experimental' : 'Pedir ajuda ao tutor'}</summary>
    <form className="ln-form" onSubmit={async event => {
      event.preventDefault()
      if (busy) return
      const fields = new FormData(event.currentTarget)
      setBusy(true); setError(''); setAnswer(undefined); setEstimate(undefined)
      try {
        const { data } = await auth.getSession()
        if (!data.session) { setError('Entre novamente para continuar.'); return }
        const response = await fetch('/api/study-assistant', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
          body: JSON.stringify({ purpose, versionId, questionId, text: fields.get('text'), allowExternalProcessing: fields.get('consent') === 'on' }),
        })
        if (!response.ok) {
          setError(response.status === 429 ? 'A cota de solicitações de hoje foi atingida.' : 'O tutor está indisponível para esta solicitação.')
          return
        }
        const result = await response.json() as { suggestion?: string; truncated?: boolean; estimate?: Estimate }
        if (result.estimate) setEstimate(result.estimate)
        else if (result.suggestion) setAnswer({ text: result.suggestion, truncated: result.truncated })
        else setError('O tutor não retornou uma sugestão.')
      } catch {
        setError('Não foi possível consultar o tutor. Tente novamente mais tarde.')
      } finally { setBusy(false) }
    }}>
      {versionId ? <p>A versão selecionada será enviada ao provedor para uma leitura experimental das competências do ENEM.</p> :
        <label>{purpose === 'study-plan' ? 'Descreva seu objetivo e tempo disponível' : 'Sua dúvida'}
          <textarea name="text" rows={3} maxLength={4000} required /></label>}
      {questionId && <small>O enunciado da questão de prática acompanha a dúvida.</small>}
      <label className="ln-consent"><input name="consent" type="checkbox" required /> Autorizo o envio deste texto ao provedor de IA. Confirme que ele está livre de dados pessoais.</label>
      <button className="ln-button ln-secondary" disabled={busy}>{busy ? 'Consultando…' : 'Enviar ao tutor'}</button>
    </form>
    {error && <Notice kind="error">{error}</Notice>}
    {answer && <section className="ln-reading ln-section" aria-live="polite">
      <h3>Sugestão automatizada</h3>
      <Suspense fallback={<p>{answer.text}</p>}>
        <TutorMarkdown text={answer.text} />
      </Suspense>
      {answer.truncated && <Notice>A resposta atingiu o limite do provedor e pode estar incompleta.</Notice>}
    </section>}
    {estimate && <section className="ln-reading ln-section" aria-live="polite"><h3>Estimativa automatizada experimental</h3>
      <p>{estimate.summary}</p><ol className="ln-list">{estimate.competencies.map(item => <li key={item.number}>
        <strong>Competência {item.number}</strong><p>{item.feedback}</p>
      </li>)}</ol>
    </section>}
  </details>
}
