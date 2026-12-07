import { createAssistantEndpoint } from '../server/assistant-endpoint.mjs'

const assist = createAssistantEndpoint(process.env)

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') res.setHeader('Allow', 'POST')
  const result = await assist(req)
  if (result.estimate) return res.status(result.status).json({ estimate: result.estimate })
  if (result.suggestion) {
    return res.status(result.status).json(result.truncated
      ? { suggestion: result.suggestion, truncated: true } : { suggestion: result.suggestion })
  }
  return res.status(result.status).json({})
}
