import { localDate } from './model.ts'
import type { Attempt, Question, StudySession } from './model'

type QuestionSummary = Pick<Question, 'id' | 'topic_id' | 'prompt'>
type Topic = { id: string; name: string; subject_id: string }

export function learningEvidence(attempts: Attempt[], catalog: QuestionSummary[], topics: Topic[]) {
  const history = [...attempts].sort((a, b) => Date.parse(b.answered_at) - Date.parse(a.answered_at) || a.id.localeCompare(b.id))
  const known = new Map(catalog.map(question => [question.id, question]))
  const latest = new Map<string, Attempt>()
  const misses = new Map<string, number>()
  for (const attempt of history) {
    if (!known.has(attempt.question_id)) continue
    if (!latest.has(attempt.question_id)) latest.set(attempt.question_id, attempt)
    if (!attempt.is_correct) misses.set(attempt.question_id, (misses.get(attempt.question_id) ?? 0) + 1)
  }
  const review = [...latest.values()].filter(item => !item.is_correct).map(item => ({
    ...item, question: known.get(item.question_id)!, misses: misses.get(item.question_id) ?? 1,
  })).sort((a, b) => b.misses - a.misses || Date.parse(b.answered_at) - Date.parse(a.answered_at))
  const topicEvidence = new Map<string, { name: string; seen: number; recentCorrect: number; pending: number }>()
  const topicNames = new Map(topics.map(topic => [topic.id, topic.name]))
  for (const [id, answer] of latest) {
    const topic = known.get(id)!.topic_id
    const entry = topicEvidence.get(topic) ?? { name: topicNames.get(topic) ?? 'Assunto do catálogo', seen: 0, recentCorrect: 0, pending: 0 }
    entry.seen += 1
    if (answer.is_correct) entry.recentCorrect += 1
    else entry.pending += 1
    topicEvidence.set(topic, entry)
  }
  const next = catalog.find(question => !latest.has(question.id))
  const recommendation = review[0] ? { kind: 'review' as const, question: review[0].question, misses: review[0].misses }
    : next ? { kind: 'practice' as const, question: next } : null
  return { review, recommendation, catalogExhausted: catalog.length > 0 && latest.size === catalog.length,
    topics: [...topicEvidence].sort((a, b) => b[1].pending - a[1].pending || a[1].name.localeCompare(b[1].name)) }
}

export function activityEvidence(attempts: Attempt[], sessions: StudySession[], today = new Date()) {
  const done = sessions.filter(item => item.ended_at !== null && Number.isFinite(Date.parse(item.ended_at)))
  const days = new Set([...attempts.map(item => item.answered_at), ...done.map(item => item.ended_at!)].flatMap(value => {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? [] : [localDate(date)]
  }))
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (!days.has(localDate(day))) day.setDate(day.getDate() - 1)
  let streak = 0
  while (days.has(localDate(day))) { streak += 1; day.setDate(day.getDate() - 1) }
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7)
  const firstDay = localDate(monday)
  const lastDay = localDate(today)
  const weekDays = [...days].filter(key => key >= firstDay && key <= lastDay).length
  const earliestMiss = new Map<string, number>()
  for (const attempt of attempts) {
    const at = Date.parse(attempt.answered_at)
    if (!attempt.is_correct && Number.isFinite(at)) {
      earliestMiss.set(attempt.question_id, Math.min(at, earliestMiss.get(attempt.question_id) ?? Infinity))
    }
  }
  const milestones = [
    { title: 'Primeira prática', earned: attempts.length > 0 },
    { title: 'Primeira sessão concluída', earned: done.length > 0 },
    { title: 'Questão retomada com acerto', earned: attempts.some(item => item.is_correct &&
      (earliestMiss.get(item.question_id) ?? Infinity) < Date.parse(item.answered_at)) },
  ]
  return { streak, weekDays, milestones }
}

export function answerTimeline(attempts: Attempt[], today = new Date()) {
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index)
    return { date: localDate(date), correct: 0, total: 0 }
  })
  const byDay = new Map(week.map(day => [day.date, day]))
  for (const attempt of attempts) {
    const date = new Date(attempt.answered_at)
    if (!Number.isFinite(date.getTime())) continue
    const day = byDay.get(localDate(date))
    if (!day) continue
    day.total += 1
    if (attempt.is_correct) day.correct += 1
  }
  return week
}
