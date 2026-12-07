import { randomInt, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const project = 'fnoiajqlydqqdxjesnzq'
const host = `https://${project}.supabase.co`
const adminId = 'e791d449-5293-40df-8363-293e615a4e1b'
const studentId = '939502c0-b8b6-441a-b4dd-b6c3873dcbef'
const mode = 'enem'
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

function check(value) {
  if (!value) throw new Error('Asserção recusada')
}

export async function rehearseDiagnostic(input, studentPage, setPhase) {
  check(input.confirm === `DIAGNOSTICO ${project}` && input.admin && input.student)
  const env = await readFile('.env.staging.local', 'utf8')
  const get = name => env.match(new RegExp(`^${name}=([^\\r\\n]*)`, 'm'))?.[1].trim()
  const key = get('VITE_STAGING_PUBLISHABLE_KEY')
  check(get('VITE_STAGING_URL') === host && get('VITE_STAGING_READY') === 'true' && /^sb_publishable_[\w-]+$/.test(key ?? ''))

  async function request(path, { method = 'GET', token, payload, status = 200, sqlstate, schema } = {}) {
    const response = await fetch(host + path, {
      method, redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=representation',
        ...(schema ? { 'Accept-Profile': schema } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    })
    const body = await response.text()
    check([status].flat().includes(response.status))
    const result = body ? JSON.parse(body) : null
    if (sqlstate) check(result?.code === sqlstate)
    return result
  }
  async function login(email, password, id) {
    const session = await request('/auth/v1/token?grant_type=password', { method: 'POST', payload: { email, password } })
    check(session?.user?.id === id && session.access_token)
    return session.access_token
  }
  const rest = (path, query, options) => request(`/rest/v1/${path}${query ? '?' + new URLSearchParams(query) : ''}`, options)
  const rpc = (name, token, payload, options) => rest(`rpc/${name}`, null, { method: 'POST', token, payload, ...options })

  setPhase('preparação do diagnóstico no Staging')
  const admin = await login('admin@lumina.example', input.admin, adminId)
  const student = await login('estudante@lumina.example', input.student, studentId)
  const filter = { select: 'id,status,completed_at', student_id: `eq.${studentId}`, study_mode: `eq.${mode}` }
  check((await rest('diagnostics', { ...filter, status: 'eq.in_progress' }, { token: student })).length === 0)
  check(Array.isArray(await rpc('get_catalog_audit', admin, { p_kind: 'content', p_item_id: randomUUID() })))
  const topic = (await rest('topics', { select: 'id', order: 'id.asc', limit: '1' }, { token: admin }))[0]
  check(uuid.test(topic?.id ?? ''))

  setPhase('criação da questão fictícia reservada')
  const addend = randomInt(2, 20)
  const total = addend + 1
  const prompt = `Ensaio fictício Lúmina ${randomUUID()} — Qual é o resultado de ${addend} + 1?`
  const question = (await rest('questions', { select: 'id' }, { method: 'POST', token: admin, status: 201,
    payload: { topic_id: topic.id, study_mode: mode, learning_level: 'basic', purpose: 'diagnostic', prompt } }))[0]?.id
  check(uuid.test(question))
  const options = await rest('question_options', { select: 'id,position' }, { method: 'POST', token: admin, status: 201,
    payload: [{ question_id: question, body: String(total), position: 1 }, { question_id: question, body: String(addend), position: 2 }] })
  const correct = options.find(option => option.position === 1)?.id
  check(uuid.test(correct) && options.length === 2)
  await rest('question_answer_keys', { select: 'question_id' }, { method: 'POST', token: admin, status: 201,
    payload: { question_id: question, correct_option_id: correct, explanation: `Somar 1 a ${addend} resulta em ${total}.` } })
  for (const status of ['in_review', 'published']) {
    const rows = await rest('questions', { id: `eq.${question}`, select: 'status' }, { method: 'PATCH', token: admin, payload: { status } })
    check(rows.length === 1 && rows[0].status === status)
  }

  setPhase('atribuição e isolamento')
  const assignment = { p_student: studentId, p_mode: mode, p_questions: [question] }
  await rpc('assign_initial_diagnostic', student, assignment, { status: 403, sqlstate: '42501' })
  const diagnostic = await rpc('assign_initial_diagnostic', admin, assignment)
  check(uuid.test(diagnostic))
  const identity = { p_diagnostic_id: diagnostic }
  const query = { ...filter, id: `eq.${diagnostic}` }
  check((await rest('diagnostics', query, { token: admin })).length === 0)
  check((await rpc('get_diagnostic_questions', admin, identity)).length === 0)
  await rpc('submit_diagnostic_answer', admin, { ...identity, p_question_id: question, p_selected_option_id: correct },
    { status: 403, sqlstate: '42501' })
  await rpc('complete_diagnostic', admin, identity, { status: 403, sqlstate: '42501' })
  const assigned = await rpc('get_diagnostic_questions', student, identity)
  const visible = ['question_position', 'question_id', 'prompt', 'option_id', 'option_position', 'option_body', 'selected_option_id']
  check(assigned.length === 2 && assigned.every(row => row.question_id === question && row.selected_option_id === null &&
    Object.keys(row).length === visible.length && visible.every(field => Object.hasOwn(row, field))))
  for (const [table, column] of [['questions', 'id'], ['question_options', 'question_id'], ['question_answer_keys', 'question_id']]) {
    check((await rest(table, { select: column, [column]: `eq.${question}` }, { token: student })).length === 0)
  }
  await rpc('submit_question_answer', student, { p_question_id: question, p_selected_option_id: correct },
    { status: 400, sqlstate: '22023' })

  setPhase('resolução conectada no navegador')
  await studentPage.solve(prompt, async () => {
    const receipt = await rpc('get_diagnostic_questions', student, identity)
    check(receipt.length === 2 && receipt.every(row => options.some(option => option.id === row.selected_option_id) &&
      Object.keys(row).length === visible.length && visible.every(field => Object.hasOwn(row, field))))
  })

  setPhase('persistência e privacidade após conclusão')
  const completed = await rest('diagnostics', query, { token: student })
  check(completed.length === 1 && completed[0].status === 'completed' && completed[0].completed_at)
  check((await rest('diagnostics', query, { token: admin })).length === 0)
  check((await rpc('get_diagnostic_questions', student, identity)).length === 0)
  check((await rest('question_attempts', { select: 'id', question_id: `eq.${question}` }, { token: student })).length === 0)
  check((await rest('question_answer_keys', { select: 'question_id', question_id: `eq.${question}` }, { token: student })).length === 0)
  for (const token of [admin, student]) {
    for (const table of ['diagnostic_answers', 'diagnostic_results']) {
      await rest(table, { select: 'diagnostic_id' }, { token, schema: 'private', status: 406, sqlstate: 'PGRST106' })
    }
  }
  await rpc('submit_diagnostic_answer', student, { ...identity, p_question_id: question, p_selected_option_id: correct },
    { status: 403, sqlstate: '42501' })
  console.log(`OK: ensaio conectado do diagnóstico ${diagnostic}. Questão fictícia ${question}.`)
}
