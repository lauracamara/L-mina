import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAssistantEndpoint } from '../server/assistant-endpoint.mjs'

const config = {
  LUMINA_AI_ENABLED: 'true',
  LUMINA_SUPABASE_URL: 'https://fnoiajqlydqqdxjesnzq.supabase.co',
  LUMINA_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
  LUMINA_SUPABASE_SECRET_KEY: 'sb_secret_fixture',
  GROQ_API_KEY: 'fixture',
  LUMINA_AI_ACCOUNT_LIMIT: '2',
  LUMINA_AI_GLOBAL_LIMIT: '5',
  LUMINA_AI_PILOT_USER_IDS: '55000000-0000-4000-8000-000000000001',
}
const id = '55000000-0000-4000-8000-000000000001'
const request = {
  method: 'POST', headers: { authorization: 'Bearer a.b.c', 'content-type': 'application/json' },
  body: { purpose: 'writing', versionId: id, allowExternalProcessing: true, userId: 'forged' },
}
const estimate = {
  summary: 'Reforce a ligação entre a tese e os exemplos.',
  competencies: [1, 2, 3, 4, 5].map(number => ({ number, feedback: `Revise a competência ${number}.` })),
}

test('disabled endpoint never performs network operations', async () => {
  const call = createAssistantEndpoint({ ...config, LUMINA_AI_ENABLED: 'false' }, () => assert.fail('Unexpected request'))
  assert.equal((await call(request)).status, 503)
})

test('only verified identity and a visible version can proceed to quota and the model', async () => {
  const calls = []
  const call = createAssistantEndpoint(config, async (url, options) => {
    calls.push(url)
    if (url.endsWith('/auth/v1/user')) return Response.json({ role: 'authenticated', id })
    if (url.includes('/essay_versions?')) {
      assert.equal(options.headers.Authorization, request.headers.authorization)
      assert.equal(options.headers.apikey, config.LUMINA_SUPABASE_PUBLISHABLE_KEY)
      return Response.json([{ body: 'Redação inteiramente fictícia.' }])
    }
    if (url.includes('/rpc/')) {
      assert.equal(JSON.parse(options.body).p_student, id)
      return Response.json(true)
    }
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions')
    assert.equal(options.body.includes(id), false)
    assert.equal(JSON.parse(options.body).response_format.json_schema.strict, true)
    return Response.json({ choices: [{ message: { content: JSON.stringify(estimate) } }] })
  })
  assert.deepEqual(await call(request), { status: 200, estimate })
  assert.equal(calls.length, 4)
})

test('another student’s version, revoked consent and exceeded quota prevent model calls', async () => {
  let rows = []
  const call = createAssistantEndpoint(config, async url => {
    if (url.endsWith('/auth/v1/user')) return Response.json({ id, role: 'authenticated' })
    if (url.includes('/essay_versions?')) return Response.json(rows)
    if (url.includes('/rpc/')) return Response.json(false)
    assert.fail('The provider must not be called')
  })
  assert.equal((await call({ ...request, body: { ...request.body, allowExternalProcessing: false } })).status, 403)
  assert.equal((await call(request)).status, 404)
  rows = [{ body: 'Texto fictício' }]
  assert.equal((await call(request)).status, 429)
})

test('somente as contas do piloto avançam e uma questão reservada não chega ao provedor', async () => {
  const account = '55000000-0000-4000-8000-000000000002'
  const outside = createAssistantEndpoint(config, async url => {
    assert.ok(url.endsWith('/auth/v1/user'))
    return Response.json({ id: account, role: 'authenticated' })
  })
  assert.equal((await outside(request)).status, 403)
  const call = createAssistantEndpoint(config, async url => {
    if (url.endsWith('/auth/v1/user')) return Response.json({ id, role: 'authenticated' })
    const requestUrl = new URL(url)
    assert.equal(requestUrl.pathname, '/rest/v1/questions')
    assert.equal(requestUrl.searchParams.get('purpose'), 'eq.practice')
    assert.equal(requestUrl.searchParams.get('status'), 'eq.published')
    assert.equal(requestUrl.searchParams.get('select'), 'prompt')
    return Response.json([])
  })
  assert.equal((await call({ ...request, body: {
    purpose: 'explanation', questionId: id, text: 'Ajude a entender', allowExternalProcessing: true,
  } })).status, 404)
})
