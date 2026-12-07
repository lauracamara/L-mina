import { createStudyAssistant } from './study-assistant.mjs'
import { parseWritingEstimate, writingEstimateFormat } from './writing-estimate.mjs'

const stagingUrl = 'https://fnoiajqlydqqdxjesnzq.supabase.co'
const groqUrl = 'https://api.groq.com/openai/v1/chat/completions'
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const bodyLimit = 24_000
const tutorInstruction = [
  'Você é um tutor educacional da Lúmina. Responda em português brasileiro e ajude o estudante a construir o raciocínio.',
  'Para uma pergunta direta, apresente a ideia central, até três passos curtos e o resultado. Desenvolva só o que a dúvida exige. Use uma tabela apenas quando ela for pedida ou simplificar a comparação. Se a tabela já resume o resultado, dispense uma conclusão repetida.',
  'Explique por que cada operação faz sentido. Se o estudante pedir uma dica, dê o próximo passo sem antecipar a solução completa. Use um método alternativo só se ajudar ou for solicitado.',
  'Verifique cálculos e equivalências antes de apontar erros. Formas equivalentes, como 20%, 0,2 e 0,20, são corretas. Se citar um erro comum, mostre a operação incorreta específica.',
  'Em porcentagem, comece pelo significado “por cem”. Explique, por exemplo, que 20% é 20/100, ou 0,20. Se mencionar deslocamento da vírgula, diga que duas posições à esquerda resultam de dividir por 100 e que o zero final não muda o valor.',
  String.raw`Use Markdown simples e use \(...\) para fórmulas em linha e \[...\] para fórmulas em bloco. Escreva valores em reais fora dos delimitadores de fórmulas.`,
  'Indique incertezas e evite inventar gabaritos, resultados oficiais ou avaliações por competência.',
].join(' ')

export function createAssistantEndpoint(env, fetcher = fetch) {
  const accountLimit = Number(env.LUMINA_AI_ACCOUNT_LIMIT)
  const globalLimit = Number(env.LUMINA_AI_GLOBAL_LIMIT)
  const pilotIds = (env.LUMINA_AI_PILOT_USER_IDS ?? '').split(',').map(item => item.trim()).filter(Boolean)
  const configured = env.LUMINA_AI_ENABLED === 'true' && env.LUMINA_SUPABASE_URL === stagingUrl &&
    /^sb_publishable_[\w-]+$/.test(env.LUMINA_SUPABASE_PUBLISHABLE_KEY ?? '') &&
    /^sb_secret_[\w-]+$/.test(env.LUMINA_SUPABASE_SECRET_KEY ?? '') && env.GROQ_API_KEY &&
    Number.isInteger(accountLimit) && accountLimit >= 1 && accountLimit <= 100 &&
    Number.isInteger(globalLimit) && globalLimit >= accountLimit && globalLimit <= 10000 &&
    pilotIds.length > 0 && pilotIds.length <= 10 && pilotIds.every(id => uuid.test(id))
  const publicKey = env.LUMINA_SUPABASE_PUBLISHABLE_KEY
  const callSupabase = (path, key, options) => fetcher(stagingUrl + path, {
    ...options, headers: { ...options.headers, apikey: key }, redirect: 'error', signal: AbortSignal.timeout(6_000),
  })
  const assist = createStudyAssistant({
    reserve: async ({ userId }) => {
      const response = await callSupabase('/rest/v1/rpc/reserve_assistant_request', env.LUMINA_SUPABASE_SECRET_KEY, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_student: userId, p_account_limit: accountLimit, p_global_limit: globalLimit }),
      })
      if (!response.ok) throw new Error('Quota unavailable')
      return (await response.json()) === true
    },
    provider: {
      async generate({ purpose, text, maxOutputTokens, signal }) {
        const writing = purpose === 'writing'
        const instruction = writing
          ? 'Faça uma leitura pedagógica experimental em português brasileiro. Analise as cinco competências em ordem: domínio da escrita formal, compreensão do tema e do gênero, seleção e organização de argumentos, coesão e proposta de intervenção. Use uma observação concreta e uma ação de revisão por competência. Indique evidência insuficiente quando faltar contexto. Não atribua notas, não reproduza dados pessoais e responda em JSON.'
          : tutorInstruction
        const response = await fetcher(groqUrl, {
          method: 'POST', redirect: 'error', signal,
          headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'openai/gpt-oss-120b', max_completion_tokens: maxOutputTokens, reasoning_effort: 'low',
            ...(writing ? { response_format: writingEstimateFormat } : {}),
            messages: [
              { role: 'system', content: instruction },
              { role: 'user', content: JSON.stringify({ purpose, text }) },
            ],
          }),
        })
        if (!response.ok) throw new Error('Provider unavailable')
        const choice = (await response.json()).choices?.[0]
        return { text: choice?.message?.content, finishReason: choice?.finish_reason }
      },
    },
  })

  return async ({ method, headers, body }) => {
    if (method !== 'POST') return { status: 405 }
    if (!configured) return { status: 503 }
    const token = headers?.authorization
    if (typeof token !== 'string' || !/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(token) || token.length > 4096) return { status: 401 }
    const contentType = headers['content-type']
    if (typeof contentType !== 'string' || !contentType.startsWith('application/json')) return { status: 415 }
    try {
      if (!body || JSON.stringify(body).length > bodyLimit) return { status: 400 }
      if (body.allowExternalProcessing !== true) return { status: 403 }
      const auth = await callSupabase('/auth/v1/user', publicKey, { headers: { Authorization: token } })
      if (!auth.ok) return { status: auth.status === 401 || auth.status === 403 ? 401 : 503 }
      const user = await auth.json()
      if (user.role !== 'authenticated' || typeof user.id !== 'string' || !uuid.test(user.id)) return { status: 401 }
      if (!pilotIds.includes(user.id)) return { status: 403 }
      let text = body.text
      if (body.purpose === 'writing') {
        if (typeof body.versionId !== 'string' || !uuid.test(body.versionId)) return { status: 400 }
        const version = await callSupabase(`/rest/v1/essay_versions?select=body&id=eq.${body.versionId}`, publicKey, {
          headers: { Authorization: token },
        })
        if (!version.ok) return { status: 503 }
        const rows = await version.json()
        if (!Array.isArray(rows) || rows.length !== 1) return { status: 404 }
        text = rows[0].body
      } else if (body.purpose === 'explanation') {
        if (typeof body.questionId !== 'string' || !uuid.test(body.questionId) || typeof text !== 'string') return { status: 400 }
        const query = new URLSearchParams({ select: 'prompt', id: `eq.${body.questionId}`, status: 'eq.published', purpose: 'eq.practice' })
        const question = await callSupabase(`/rest/v1/questions?${query}`, publicKey, { headers: { Authorization: token } })
        if (!question.ok) return { status: 503 }
        const rows = await question.json()
        if (!Array.isArray(rows) || rows.length !== 1 || typeof rows[0].prompt !== 'string') return { status: 404 }
        text = `Enunciado público de prática: ${rows[0].prompt}\nDúvida do estudante: ${text}`
      }
      const result = await assist({ userId: user.id, purpose: body.purpose, text, allowExternalProcessing: true })
      if (body.purpose !== 'writing' || result.status !== 200) return result
      if (result.truncated) return { status: 503 }
      const estimate = parseWritingEstimate(result.suggestion)
      return estimate ? { status: 200, estimate } : { status: 503 }
    } catch {
      return { status: 503 }
    }
  }
}
