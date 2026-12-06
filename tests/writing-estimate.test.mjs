import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseWritingEstimate } from '../server/writing-estimate.mjs'

const competencies = [5, 3, 1, 4, 2].map(number => ({ number, feedback: `Revisão da competência ${number}.` }))

test('organiza a devolutiva de cinco competências sem transformar campos extras em nota', () => {
  const result = parseWritingEstimate(JSON.stringify({ summary: ' Revise a coesão. ', competencies, total: 1000 }))
  assert.deepEqual(result.competencies.map(item => item.number), [1, 2, 3, 4, 5])
  assert.equal(result.summary, 'Revise a coesão.')
  assert.equal('total' in result, false)
})

test('recusa texto não estruturado, competência duplicada e orientação vazia', () => {
  assert.equal(parseWritingEstimate('Sua nota ficou ótima.'), null)
  assert.equal(parseWritingEstimate(JSON.stringify({ summary: 'Resumo', competencies: competencies
    .map(item => ({ ...item, number: 1 })) })), null)
  assert.equal(parseWritingEstimate(JSON.stringify({ summary: 'Resumo', competencies: competencies
    .map(item => ({ ...item, feedback: '' })) })), null)
})
