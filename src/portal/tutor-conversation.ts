import { useRef, useState } from 'react'
import { requestAssistant } from './assistant-client'
import type { TutorAnswer } from './assistant-client'

type Turn = { question: string; answer?: TutorAnswer; error?: string }

export function useTutorConversation(enabled: boolean, send = requestAssistant) {
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)

  async function submit(consent: boolean) {
    const question = draft.trim()
    if (!enabled || !consent || !question || question.length > 4000 || sending.current) return
    sending.current = true
    setBusy(true)
    setDraft('')
    setTurns(previous => [...previous, { question }])
    try {
      const result = await send({ purpose: 'tutor', text: question, allowExternalProcessing: true })
      setTurns(previous => [...previous.slice(0, -1), 'answer' in result
        ? { question, answer: result.answer }
        : { question, error: 'error' in result ? result.error : 'Não foi possível exibir a resposta do Tutor.' }])
    } catch {
      setTurns(previous => [...previous.slice(0, -1), { question, error: 'Não foi possível consultar o Tutor. Tente novamente mais tarde.' }])
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  function reset() {
    if (sending.current) return
    setTurns([])
    setDraft('')
  }

  return { enabled, turns, draft, setDraft, busy, submit, reset }
}

export type TutorConversation = ReturnType<typeof useTutorConversation>
