export const writingEstimateFormat = {
  type: 'json_schema',
  json_schema: {
    name: 'lumina_writing_estimate',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['summary', 'competencies'],
      properties: {
        summary: { type: 'string' },
        competencies: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['number', 'feedback'],
            properties: { number: { type: 'integer', enum: [1, 2, 3, 4, 5] }, feedback: { type: 'string' } },
          },
        },
      },
    },
  },
}

export function parseWritingEstimate(text) {
  try {
    const value = JSON.parse(text)
    if (typeof value?.summary !== 'string' || !value.summary.trim() || value.summary.length > 800 ||
        !Array.isArray(value.competencies) || value.competencies.length !== 5) return null
    const sorted = [...value.competencies].sort((a, b) => a?.number - b?.number)
    if (!sorted.every((item, index) => item?.number === index + 1 && typeof item.feedback === 'string' &&
        item.feedback.trim() && item.feedback.length <= 700)) return null
    return { summary: value.summary.trim(), competencies: sorted.map(({ number, feedback }) => ({ number, feedback: feedback.trim() })) }
  } catch {
    return null
  }
}
