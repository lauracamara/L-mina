import { lazy, Suspense } from 'react'
import type { TutorAnswer } from './assistant-client'
import { Loading, Notice } from './ui'

const TutorMarkdown = lazy(async () => ({ default: (await import('./tutor-markdown')).TutorMarkdown }))

export function TutorReply({ answer }: { answer: TutorAnswer }) {
  return <>
    <Suspense fallback={<Loading message="Preparando a resposta…" />}>
      <TutorMarkdown text={answer.text} />
    </Suspense>
    {answer.truncated && <Notice>A resposta atingiu o limite do provedor e pode estar incompleta.</Notice>}
  </>
}
