import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activityEvidence, answerTimeline, learningEvidence } from '../src/portal/learning.ts'
import { validRoutine } from '../src/portal/model.ts'

const questions = [
  { id: 'one', topic_id: 'math', prompt: 'First' },
  { id: 'two', topic_id: 'math', prompt: 'Second' },
  { id: 'three', topic_id: 'math', prompt: 'Third' },
]
const topics = [{ id: 'math', subject_id: 'math', name: 'Matemática' }]

function attempt(id, question_id, is_correct, day, hour = 10) {
  return { id, question_id, is_correct, answered_at: new Date(2026, 11, day, hour).toISOString() }
}

test('recommendations prioritize frequent unresolved mistakes and exclude unavailable questions', () => {
  const history = [attempt('a', 'one', false, 1), attempt('b', 'one', false, 2),
    attempt('c', 'two', false, 3), attempt('d', 'reserved', false, 4)]
  const result = learningEvidence(history, questions, topics)
  assert.deepEqual(result.review.map(item => [item.question_id, item.misses]), [['one', 2], ['two', 1]])
  assert.equal(result.recommendation.kind, 'review')
  assert.equal(result.recommendation.question.id, 'one')
})

test('a later correct answer clears the review and practice suggests a new question', () => {
  const history = [attempt('b', 'one', true, 3), attempt('a', 'one', false, 1)]
  const result = learningEvidence(history, questions, topics)
  assert.equal(result.review.length, 0)
  assert.equal(result.recommendation.kind, 'practice')
  assert.equal(result.recommendation.question.id, 'two')
  assert.deepEqual(result.topics[0][1], { name: 'Matemática', seen: 1, recentCorrect: 1, pending: 0 })
})

test('activity counts distinct days and ignores unfinished sessions', () => {
  const history = [attempt('a', 'one', false, 3), attempt('b', 'one', true, 4)]
  const sessions = [{ ended_at: new Date(2026, 11, 4, 12).toISOString() }, { ended_at: null }]
  const result = activityEvidence(history, sessions, new Date(2026, 11, 5))
  assert.equal(result.streak, 2)
  assert.equal(result.weekDays, 2)
  assert.deepEqual(result.milestones.map(item => item.earned), [true, true, true])
})

test('prior correct answers and unfinished sessions do not unlock recovery milestones', () => {
  const history = [attempt('a', 'one', true, 1), attempt('b', 'one', false, 2)]
  const result = activityEvidence(history, [{ ended_at: null }], new Date(2026, 11, 5))
  assert.equal(result.streak, 0)
  assert.deepEqual(result.milestones.map(item => item.earned), [true, false, false])
})

test('timeline keeps empty days and aggregates only the displayed dates', () => {
  const history = [attempt('old', 'one', true, 1), attempt('new', 'one', true, 8), attempt('newer', 'two', false, 8)]
  const days = answerTimeline(history, new Date(2026, 11, 8))
  assert.equal(days.length, 7)
  assert.deepEqual(days[0], { date: '2026-12-02', correct: 0, total: 0 })
  assert.deepEqual(days.at(-1), { date: '2026-12-08', correct: 1, total: 2 })
})

test('routine preferences reject corrupt or unsafe metadata values', () => {
  const routine = { mode: 'enem', goal: 'Revisar matemática', minutes: 25, days: 4 }
  assert.equal(validRoutine(routine), true)
  assert.equal(validRoutine({ ...routine, minutes: Infinity }), false)
  assert.equal(validRoutine({ ...routine, days: 1.5 }), false)
  assert.equal(validRoutine({ ...routine, mode: 'other' }), false)
})
