import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createStudyAssistant } from '../server/study-assistant.mjs'

const input = { userId: 'fictional', purpose: 'tutor', text: 'Como interpretar uma escala?', allowExternalProcessing: true }

test('invalid, unauthenticated and unapproved requests never reach the provider', async () => {
  let providerCalls = 0
  const assist = createStudyAssistant({ provider: { generate: async () => { providerCalls++ } }, reserve: async () => true })
  assert.deepEqual(await assist({ ...input, userId: '' }), { status: 401 })
  assert.deepEqual(await assist({ ...input, purpose: 'diagnostic' }), { status: 400 })
  assert.deepEqual(await assist({ ...input, text: 'x'.repeat(12_001) }), { status: 400 })
  assert.deepEqual(await assist({ ...input, allowExternalProcessing: false }), { status: 403 })
  assert.equal(providerCalls, 0)
})

test('an exhausted budget or absent configuration returns a bounded failure', async () => {
  let providerCalls = 0
  const provider = { generate: async () => { providerCalls++ } }
  assert.deepEqual(await createStudyAssistant({ provider, reserve: async () => false })(input), { status: 429 })
  assert.deepEqual(await createStudyAssistant({})(input), { status: 503 })
  assert.equal(providerCalls, 0)
})

test('the provider receives bounded input without the account id, and its errors stay private', async () => {
  const assist = createStudyAssistant({
    reserve: async budget => budget.userId === input.userId && budget.outputTokens === 800,
    provider: { generate: async request => {
      assert.equal(request.maxOutputTokens, 800)
      assert.equal(request.signal instanceof AbortSignal, true)
      assert.equal('userId' in request, false)
      return { text: 'Observe a unidade em cada eixo.', finishReason: 'stop' }
    } },
  })
  assert.deepEqual(await assist(input), { status: 200, suggestion: 'Observe a unidade em cada eixo.' })
  const failing = createStudyAssistant({
    reserve: async () => true, provider: { generate: async () => { throw new Error('internal provider detail') } },
  })
  assert.deepEqual(await failing(input), { status: 503 })
})
