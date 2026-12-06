import { readLocal, saveLocal } from './model'
import type { Lesson, Mode } from './model'

export type EditorialStatus = 'draft' | 'in_review' | 'published'
export type EditorialContent = Omit<Lesson, 'body'> & { slug: string; body: string | null; study_mode: Mode; status: EditorialStatus }
export type NoticeDraft = { id: string; title: string; institution: string; board: string; position: string; subjects: string; summary: string; status: EditorialStatus }

export const editorialLabels: Record<EditorialStatus, string> = { draft: 'Rascunho', in_review: 'Em revisão', published: 'Publicado' }
export const editorialNext: Record<EditorialStatus, EditorialStatus> = { draft: 'in_review', in_review: 'published', published: 'draft' }
export const editorialAction: Record<EditorialStatus, string> = { draft: 'Enviar para revisão', in_review: 'Publicar', published: 'Retirar do catálogo' }

export const demoEditorialContents = () => readLocal<EditorialContent[]>('demo:editorial:contents', [])
export const demoNoticeDrafts = () => readLocal<NoticeDraft[]>('demo:editorial:notices', [])
export const saveDemoEditorialContents = (next: EditorialContent[]) => saveLocal('demo:editorial:contents', next)
export const saveDemoNotices = (next: NoticeDraft[]) => saveLocal('demo:editorial:notices', next)
