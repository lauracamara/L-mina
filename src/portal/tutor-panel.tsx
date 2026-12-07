import { useEffect, useRef, useState } from 'react'
import type { TutorConversation } from './tutor-conversation'
import { TutorReply } from './tutor-reply'
import { Loading, Notice } from './ui'

const suggestions = [
  'Como começo a resolver uma questão de porcentagem?',
  'Como estruturo o argumento principal de uma redação?',
  'Como organizo uma revisão de 25 minutos?',
]

export default function TutorPanel({ state, floating, onSwitch, onClose }: {
  state: TutorConversation; floating: boolean; onSwitch: () => void; onClose?: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const message = useRef<HTMLTextAreaElement>(null)
  const transcript = useRef<HTMLOListElement>(null)
  const [consent, setConsent] = useState(false)

  useEffect(() => {
    const panel = dialog.current
    if (!panel) return
    panel.showModal()
    heading.current?.focus()
    return () => panel.close()
  }, [floating])

  useEffect(() => {
    const list = transcript.current
    if (list) list.scrollTop = list.scrollHeight
  }, [state.turns.length])

  const content = <>
    <header className="ln-tutor-header">
      <div>{floating ? <h2 id="tutor-title" ref={heading} tabIndex={-1}>Tutor Lúmina</h2> : <h1 id="tutor-title">Tutor Lúmina</h1>}
        {state.enabled && <p>Respostas geradas por IA.</p>}
      </div>
      <div className="ln-tutor-controls">
        <button type="button" className="ln-link-button" onClick={onSwitch}>{floating ? 'Tela inteira' : 'Voltar à janela'}</button>
        {floating && <button type="button" className="ln-icon-button" aria-label="Fechar Tutor Lúmina" onClick={onClose}>×</button>}
      </div>
    </header>
    <div className="ln-tutor-content">
      {!state.enabled ? <Notice>O Tutor está desativado neste ambiente. A ajuda por IA fica disponível apenas em um piloto com acesso autorizado.</Notice> : <>
        <div className="ln-tutor-actions">
          {state.turns.length > 0 && <button className="ln-link-button" type="button" disabled={state.busy} onClick={() => {
            state.reset()
            setConsent(false)
            message.current?.focus()
          }}>Nova conversa</button>}
        </div>
        {state.turns.length > 0 ? <ol className="ln-tutor-transcript" aria-label="Conversa com Tutor Lúmina" ref={transcript} tabIndex={0}>
          {state.turns.map(({ question, answer, error }, index) => <li key={index}>
            <p className="ln-tutor-question"><strong>Você</strong>{question}</p>
            {answer && <div className="ln-tutor-response" role="status"><strong>Tutor Lúmina</strong><TutorReply answer={answer} /></div>}
            {error && <Notice kind="error">{error}</Notice>}
          </li>)}
        </ol> : <div className="ln-tutor-suggestions" aria-label="Sugestões de perguntas">
          {suggestions.map(question => <button className="ln-button ln-secondary" key={question} type="button" onClick={() => {
            state.setDraft(question)
            message.current?.focus()
          }}>{question}</button>)}
        </div>}
        {state.busy && <Loading message="Consultando o Tutor…" />}
        <form className="ln-form ln-tutor-form" onSubmit={event => {
          event.preventDefault()
          if (!consent || !state.draft.trim() || state.busy) return
          void state.submit(consent)
          setConsent(false)
        }}>
          <label>Sua mensagem<textarea ref={message} value={state.draft} rows={floating ? 2 : 3}
            maxLength={4000} required onChange={event => state.setDraft(event.target.value)} /></label>
          <label className="ln-consent">
            <input type="checkbox" required checked={consent} onChange={event => setConsent(event.target.checked)} />
            Autorizo o envio desta mensagem ao provedor de IA. Use apenas dados fictícios.
          </label>
          <button className="ln-button" disabled={state.busy}>{state.busy ? 'Enviando…' : 'Enviar mensagem'}</button>
        </form>
      </>}
    </div>
  </>

  return floating
    ? <dialog id="ln-tutor-dialog" className="ln-tutor-dialog" ref={dialog} aria-labelledby="tutor-title" onCancel={event => {
      event.preventDefault()
      onClose?.()
    }}>{content}</dialog>
    : <section className="ln-tutor-page" aria-labelledby="tutor-title">{content}</section>
}
