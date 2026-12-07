import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let TutorMarkdown

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  const renderer = await server.ssrLoadModule('/src/portal/tutor-markdown.tsx')
  TutorMarkdown = renderer.TutorMarkdown
})

after(async () => { await server?.close() })

function render(text) {
  return renderToStaticMarkup(createElement(TutorMarkdown, { text }))
}

test('renderiza Markdown, tabelas e fórmulas usuais sem interpretar moeda como LaTeX', () => {
  const html = render(String.raw`## Desconto

**Preço final:** R$ 120,00. O preço inicial era R$ 150,00.

Temos \(20\%=\frac{20}{100}=0{,}20\).

\[
150 \times 0{,}80 = 120
\]

| Conceito | Valor |
| --- | --- |
| Desconto | R$ 30,00 |
`)
  assert.match(html, /<h4>Desconto<\/h4>/)
  assert.match(html, /<strong>Preço final:<\/strong> R\$ 120,00/)
  assert.match(html, /<table>/)
  assert.equal((html.match(/<math\b/g) ?? []).length, 2)
  assert.match(html, /class="katex-display"/)
})

test('mantém delimitadores em código e ignora HTML, imagens e links externos', () => {
  const html = render([
    'Os delimitadores são `\\(1+1\\)`.',
    'Veja [exemplo](https://example.invalid) e ![imagem](https://example.invalid/img.png).',
    '<img src="https://example.invalid">',
    '\\(\\href{https://example.invalid}{x}\\)',
  ].join('\n\n'))
  assert.match(html, /<code>\\\(1\+1\\\)<\/code>/)
  assert.match(html, /exemplo/)
  assert.doesNotMatch(html, /<(?:a|img|script)\b|\b(?:href|src)="https?:/i)
})
