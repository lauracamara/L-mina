const purposes = new Set(['tutor', 'explanation', 'practice', 'study-plan', 'writing'])
const maxInputCharacters = 12_000
const maxOutputTokens = 800

/**
 * Server-only handler. Authenticate the request and resolve eligible context before
 * calling it. reserve must atomically enforce account and global budgets.
 */
export function createStudyAssistant({ provider, reserve }) {
  return async function assist({ userId, purpose, text, allowExternalProcessing = false }) {
    if (typeof userId !== 'string' || !userId) return { status: 401 }
    if (!purposes.has(purpose) || typeof text !== 'string' || !text.trim() || text.length > maxInputCharacters) return { status: 400 }
    if (!provider || !reserve) return { status: 503 }
    if (!allowExternalProcessing) return { status: 403 }

    try {
      const allowed = await reserve({ userId, inputCharacters: text.length, outputTokens: maxOutputTokens })
      if (!allowed) return { status: 429 }
      const answer = await provider.generate({ purpose, text: text.trim(), maxOutputTokens, signal: AbortSignal.timeout(12_000) })
      return typeof answer === 'string' && answer.trim() && answer.length <= maxInputCharacters
        ? { status: 200, suggestion: answer.trim() }
        : { status: 503 }
    } catch {
      return { status: 503 }
    }
  }
}
