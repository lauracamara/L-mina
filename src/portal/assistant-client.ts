import { supabase } from '../lib/supabase'

export type AssistantRequest = {
  purpose: 'tutor' | 'explanation' | 'practice' | 'study-plan' | 'writing'
  versionId?: string
  questionId?: string
  text: FormDataEntryValue | null
  allowExternalProcessing: boolean
}

export type TutorAnswer = { text: string; truncated?: boolean }
export type Estimate = { summary: string; competencies: { number: number; feedback: string }[] }
type AssistantResult = { answer: TutorAnswer } | { estimate: Estimate } | { error: string }

export const tutorEnabled = import.meta.env.VITE_STAGING_AI_READY === 'true' && Boolean(supabase)

export async function requestAssistant(request: AssistantRequest): Promise<AssistantResult> {
  if (!tutorEnabled || !supabase) return { error: 'O Tutor está desativado neste ambiente.' }
  if (!request.allowExternalProcessing) return { error: 'Autorize o envio deste texto para continuar.' }
  try {
    const { data } = await supabase.auth.getSession()
    if (!data.session) return { error: 'Entre novamente para continuar.' }
    const response = await fetch('/api/study-assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
      body: JSON.stringify(request),
    })
    if (response.status === 401) return { error: 'Entre novamente para continuar.' }
    if (response.status === 429) return { error: 'A cota de solicitações de hoje foi atingida.' }
    if (!response.ok) return { error: 'O Tutor está indisponível para esta solicitação.' }
    const result = await response.json() as { suggestion?: string; truncated?: boolean; estimate?: Estimate }
    if (result.estimate) return { estimate: result.estimate }
    if (result.suggestion?.trim()) return { answer: { text: result.suggestion, truncated: result.truncated } }
    return { error: 'O Tutor não retornou uma resposta.' }
  } catch {
    return { error: 'Não foi possível consultar o Tutor. Tente novamente mais tarde.' }
  }
}
