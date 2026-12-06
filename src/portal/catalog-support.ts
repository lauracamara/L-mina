import type { EditorialStatus, NoticeDraft } from './editorialModel'
import type { Mode } from './model'
import { client, data, taxonomy } from './services'

type NoticeRow = Omit<NoticeDraft, 'subjects'>
type Association = { notice_id: string; topic_id: string }
export type EssayTheme = { id: string; study_mode: Mode; title: string; guidance: string; status: EditorialStatus }

export async function examNotices(editor = false) {
  const query = client().from('exam_notices').select('id,title,institution,board,position,summary,status').order('title')
  const [result, associations, labels] = await Promise.all([
    editor ? query : query.eq('status', 'published'),
    client().from('exam_notice_topics').select('notice_id,topic_id'),
    taxonomy(false),
  ])
  const topics = new Map(labels.topics.map(topic => [topic.id, topic]))
  const subjects = new Map(labels.subjects.map(subject => [subject.id, subject.name]))
  const rows = data<Association[]>(associations)
  return data<NoticeRow[]>(result).map(notice => {
    const topicIds = rows.filter(item => item.notice_id === notice.id).map(item => item.topic_id)
    const names = topicIds.flatMap(id => {
      const topic = topics.get(id)
      const subject = topic && subjects.get(topic.subject_id)
      return subject ? [subject] : []
    })
    return { ...notice, topicIds, subjects: [...new Set(names)].join(', ') }
  })
}

export async function saveNotice({ id, title, institution, board, position, summary }: NoticeRow, existing: boolean) {
  const fields = { title, institution, board, position, summary }
  const table = client().from('exam_notices')
  data(await (existing ? table.update(fields).eq('id', id).eq('status', 'draft')
    : table.insert({ ...fields, id })).select('id').single())
}

export async function setNoticeTopic(notice: string, topic: string, remove: boolean) {
  const table = client().from('exam_notice_topics')
  data(await (remove ? table.delete().eq('notice_id', notice).eq('topic_id', topic) : table.insert({ notice_id: notice, topic_id: topic }))
    .select('topic_id').single())
}

export async function essayThemes(mode?: Mode) {
  const query = client().from('essay_themes').select('id,title,guidance,study_mode,status').order('title')
  return data<EssayTheme[]>(await (mode ? query.eq('study_mode', mode).eq('status', 'published') : query))
}

export async function saveEssayTheme(theme: Omit<EssayTheme, 'id' | 'status'>, id?: string) {
  const table = client().from('essay_themes')
  data(await (id ? table.update(theme).eq('id', id).eq('status', 'draft') : table.insert(theme)).select('id').single())
}

type EssayReview = { id: string; review_type: 'automated_estimate' | 'administrative'; overall_feedback: string | null; created_at: string }

export async function essayAssessment(version: string) {
  const [submission, reviews] = await Promise.all([
    client().from('essay_submissions').select('submitted_at').eq('version_id', version).maybeSingle(),
    client().from('essay_reviews').select('id,review_type,overall_feedback,created_at').eq('version_id', version).order('created_at', { ascending: false }),
  ])
  const history = data<EssayReview[]>(reviews)
  const feedback = history.length ? data<{ review_id: string; competency: number; feedback: string }[]>(await client()
    .from('essay_competency_feedback').select('review_id,competency,feedback').in('review_id', history.map(item => item.id)).order('competency')) : []
  return { submission: data<{ submitted_at: string } | null>(submission), history, feedback }
}

export async function submitEssayVersion(id: string) {
  data(await client().from('essay_submissions').upsert({ version_id: id }, { ignoreDuplicates: true }))
}

export async function learningMastery(mode: Mode) {
  return data<{ topic_id: string; learning_level: string; observed: number; correct: number; demonstrated: boolean; review_due: string }[]>(
    await client().rpc('learning_mastery', { p_mode: mode }))
}
