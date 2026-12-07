import type { ReactNode } from 'react'
import Markdown from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import 'katex/dist/katex.min.css'

const plugins = [remarkGfm, [remarkMath, { singleDollarTextMath: false }]] satisfies NonNullable<Parameters<typeof Markdown>[0]['remarkPlugins']>
const mathPlugins = [[rehypeKatex, { trust: false, maxExpand: 100, maxSize: 20 }]] satisfies NonNullable<Parameters<typeof Markdown>[0]['rehypePlugins']>

function normalizeMath(text: string) {
  return text.replace(/(`+|~{3,})[\s\S]*?\1|\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g,
    (token, fence: string | undefined, inline: string | undefined, display: string | undefined, offset: number) => {
      if (fence) return token
      const formula = (inline ?? display)?.trim()
      if (!formula) return token
      const lineStart = offset === 0 ? 0 : text.lastIndexOf('\n', offset - 1) + 1
      const indent = text.slice(lineStart, offset)
      if (display && /^[ \t]*$/.test(indent) && /^[ \t]*(?:\r?\n|$)/.test(text.slice(offset + token.length))) {
        const lines = formula.split(/\r?\n/).map(line => `${indent}${line.trim()}`)
        return ['$$', ...lines, `${indent}$$`].join('\n')
      }
      return `$$${formula.replace(/\s*\r?\n\s*/g, ' ')}$$`
    })
}

function AnswerHeading({ children }: { children?: ReactNode }) {
  return <h4>{children}</h4>
}

export function TutorMarkdown({ text }: { text: string }) {
  return <div className="ln-tutor-answer">
    <Markdown skipHtml disallowedElements={['a', 'img']} unwrapDisallowed
      remarkPlugins={plugins} rehypePlugins={mathPlugins}
      components={{
        h1: AnswerHeading, h2: AnswerHeading, h3: AnswerHeading,
        table: ({ children }) => <div className="ln-tutor-table" role="region" aria-label="Tabela da resposta" tabIndex={0}>
          <table>{children}</table>
        </div>,
      }}>
      {normalizeMath(text)}
    </Markdown>
  </div>
}
