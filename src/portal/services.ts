import { supabase } from '../lib/supabase'
import { demoAnswer, demoLessons, demoQuestions, demoSubjects, demoTopics, localDate, readLocal, saveLocal } from './model'
import type { Attempt, Choice, Essay, EssayVersion, Lesson, Mode, Plan, Profile, Question, StudySession, Subject, Task } from './model'
import { activityEvidence, learningEvidence } from './learning'
import { demoEditorialContents, editorialNext, saveDemoEditorialContents } from './editorialModel'
import type { EditorialContent, EditorialStatus } from './editorialModel'

export function client() {
  if (!supabase) throw new Error('Staging indisponível.')
  return supabase
}

export function data<T>(result: { data: unknown; error: unknown }): T {
  if (result.error) throw new Error('Falha ao acessar os dados.')
  return result.data as T
}

export async function profile(user: string) {
  return data<Profile | null>(await client().from('profiles').select('id,display_name,created_at').eq('id', user).maybeSingle())
}

export async function saveProfile(user: string, name: string, exists: boolean) {
  const table = client().from('profiles')
  const operation = exists ? table.update({ display_name: name }).eq('id', user) : table.insert({ id: user, display_name: name })
  return data<Profile>(await operation.select('id,display_name,created_at').single())
}

type Topic = { id: string; name: string; subject_id: string }
export async function taxonomy(demo: boolean) {
  if (demo) return { subjects: demoSubjects, topics: demoTopics }
  const [subjects, topics] = await Promise.all([
    client().from('subjects').select('id,name').eq('is_active', true).order('display_order'),
    client().from('topics').select('id,name,subject_id').order('name'),
  ])
  return { subjects: data<Subject[]>(subjects), topics: data<Topic[]>(topics) }
}

export async function library(demo: boolean, mode: Mode) {
  const [labels, lessons] = await Promise.all([taxonomy(demo), demo ? [...demoLessons(mode),
    ...demoEditorialContents().filter(item => item.status === 'published' && item.study_mode === mode)] : client().from('contents')
    .select('id,topic_id,title,body,learning_level,content_kind').eq('status', 'published').eq('study_mode', mode)
    .order('title').then(data<Lesson[]>)])
  return { ...labels, lessons }
}

async function practiceCatalog(demo: boolean, mode: Mode) {
  if (demo) return demoQuestions(mode)
  return data<Omit<Question, 'options'>[]>(await client().from('questions').select('id,topic_id,prompt,difficulty_label')
    .eq('study_mode', mode).eq('status', 'published').eq('purpose', 'practice').order('id').limit(80))
}

export async function practice(demo: boolean, mode: Mode): Promise<Question[]> {
  if (demo) return demoQuestions(mode)
  const questions = await practiceCatalog(demo, mode)
  if (!questions.length) return []
  const choices = data<(Choice & { question_id: string })[]>(await client().from('question_options')
    .select('id,question_id,body,position').in('question_id', questions.map(question => question.id)).order('position'))
  return questions.map(question => ({ ...question, options: choices.filter(choice => choice.question_id === question.id) }))
}

export async function answerPractice(demo: boolean, mode: Mode, question: string, choice: string) {
  if (!demo) {
    return data<{ is_correct: boolean; explanation: string | null }[]>(await client().rpc('submit_question_answer', {
      p_question_id: question, p_selected_option_id: choice,
    }))[0]
  }
  const result = demoAnswer(question, choice)
  const key = `demo:${mode}:attempts`
  saveLocal(key, [{ id: crypto.randomUUID(), question_id: question, is_correct: result.is_correct, answered_at: new Date().toISOString() },
    ...readLocal<Attempt[]>(key, [])])
  return result
}

type PracticeSetSummary = { id: string; question_count: number; correct_count: number; submitted_at: string }

export async function practiceSetHistory(user: string, mode: Mode) {
  return data<PracticeSetSummary[]>(await client().from('practice_sets').select('id,question_count,correct_count,submitted_at')
    .eq('student_id', user).eq('study_mode', mode).order('submitted_at', { ascending: false }).limit(20))
}

export async function finishPracticeSet(id: string, mode: Mode, questions: Question[], choices: string[]) {
  const rows = data<Pick<PracticeSetSummary, 'question_count' | 'correct_count'>[]>(await client().rpc('complete_practice_set', {
    p_id: id, p_study_mode: mode, p_answers: questions.map((question, i) => ({ question_id: question.id, option_id: choices[i] })),
  }))
  if (!rows.length || rows[0].question_count !== questions.length) throw new Error('Resultado indisponível.')
  return rows[0].correct_count
}

export async function progress(demo: boolean, user: string, mode: Mode) {
  if (demo) return { attempts: readLocal<Attempt[]>(`demo:${mode}:attempts`, []), sessions: readLocal<StudySession[]>(`demo:${mode}:sessions`, []) }
  const [attempts, sessions] = await Promise.all([
    client().from('question_attempts').select('id,question_id,is_correct,answered_at').eq('student_id', user).order('answered_at', { ascending: false }).limit(200),
    client().from('study_sessions').select('id,plan_item_id,started_at,ended_at').eq('student_id', user).order('started_at', { ascending: false }).limit(200),
  ])
  return { attempts: data<Attempt[]>(attempts), sessions: data<StudySession[]>(sessions) }
}

export async function learningSnapshot(demo: boolean, user: string, mode: Mode) {
  const [stats, catalog, labels] = await Promise.all([progress(demo, user, mode), practiceCatalog(demo, mode), taxonomy(demo)])
  return { ...stats, evidence: learningEvidence(stats.attempts, catalog, labels.topics), habit: activityEvidence(stats.attempts, stats.sessions) }
}

export async function schedule(demo: boolean, user: string, mode: Mode) {
  if (demo) return { plans: readLocal<Plan[]>(`demo:${mode}:plans`, []), tasks: readLocal<Task[]>(`demo:${mode}:tasks`, []),
    subjects: demoSubjects, topics: demoTopics, sessions: readLocal<StudySession[]>(`demo:${mode}:sessions`, []) }
  const [planRows, items, labels, sessions] = await Promise.all([
    client().from('study_plans').select('id,title').eq('student_id', user).eq('study_mode', mode).eq('status', 'active').order('created_at'),
    client().from('study_plan_items').select('id,subject_id,scheduled_at,estimated_minutes,status')
      .eq('student_id', user).eq('study_mode', mode).order('scheduled_at'),
    taxonomy(false),
    client().from('study_sessions').select('id,plan_item_id,started_at,ended_at').eq('student_id', user).order('started_at', { ascending: false }).limit(200),
  ])
  return { plans: data<Plan[]>(planRows), tasks: data<Task[]>(items), subjects: labels.subjects, topics: labels.topics, sessions: data<StudySession[]>(sessions) }
}

export async function addPlan(demo: boolean, user: string, mode: Mode, title: string) {
  const key = `demo:${mode}:plans`
  if (demo) { saveLocal(key, [...readLocal<Plan[]>(key, []), { id: crypto.randomUUID(), title }]); return }
  data(await client().from('study_plans').insert({ student_id: user, study_mode: mode, title, start_date: localDate() }))
}

export async function addTask(demo: boolean, user: string, mode: Mode, plan: string, subject: string, time: string, minutes: number, topic?: string) {
  const fields = { subject_id: subject, topic_id: topic ?? null, scheduled_at: new Date(time).toISOString(), estimated_minutes: minutes }
  const key = `demo:${mode}:tasks`
  if (demo) { saveLocal(key, [...readLocal<Task[]>(key, []), { ...fields, id: crypto.randomUUID(), status: 'planned' }]); return }
  data(await client().from('study_plan_items').insert({ ...fields, plan_id: plan, student_id: user }))
}

export async function moveTask(demo: boolean, user: string, mode: Mode, task: Task, time: string, minutes: number) {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 480) throw new Error('Duração inválida.')
  const changes = { scheduled_at: new Date(time).toISOString(), estimated_minutes: minutes }
  if (demo) {
    const key = `demo:${mode}:tasks`
    const tasks = readLocal<Task[]>(key, [])
    if (!tasks.some(item => item.id === task.id && item.status === 'planned' && item.scheduled_at === task.scheduled_at)) throw new Error('Atividade alterada.')
    saveLocal(key, tasks.map(item => item.id === task.id ? { ...item, ...changes } : item))
    return
  }
  data(await client().from('study_plan_items').update(changes).eq('id', task.id).eq('student_id', user)
    .eq('study_mode', mode).eq('status', 'planned').eq('scheduled_at', task.scheduled_at)
    .eq('estimated_minutes', task.estimated_minutes).select('id').single())
}

export async function studySession(demo: boolean, mode: Mode, task: string, session?: string) {
  if (!demo) {
    data(await (session ? client().rpc('finish_study_session', { p_session_id: session })
      : client().rpc('start_study_session', { p_plan_item_id: task })))
    return
  }
  const sessionKey = `demo:${mode}:sessions`
  const sessions = readLocal<StudySession[]>(sessionKey, [])
  if (!session) {
    saveLocal(sessionKey, [{ id: crypto.randomUUID(), plan_item_id: task, started_at: new Date().toISOString(), ended_at: null }, ...sessions])
  } else {
    saveLocal(sessionKey, sessions.map(item => item.id === session ? { ...item, ended_at: new Date().toISOString() } : item))
    const taskKey = `demo:${mode}:tasks`
    saveLocal(taskKey, readLocal<Task[]>(taskKey, []).map(item => item.id === task ? { ...item, status: 'completed' } : item))
  }
}

export async function essays(demo: boolean, user: string) {
  if (demo) return { records: readLocal<Essay[]>('demo:essays', []), versions: readLocal<EssayVersion[]>('demo:versions', []) }
  const records = data<Essay[]>(await client().from('essays').select('id,title,theme').eq('student_id', user).order('created_at', { ascending: false }))
  const versions = records.length ? data<EssayVersion[]>(await client().from('essay_versions').select('id,essay_id,version_number,body')
    .in('essay_id', records.map(item => item.id)).order('version_number', { ascending: false })) : []
  return { records, versions }
}

export async function createEssay(demo: boolean, user: string, title: string, theme: string) {
  if (!demo) return data<Essay>(await client().from('essays').insert({ student_id: user, title, theme: theme || null }).select('id,title,theme').single()).id
  const id = crypto.randomUUID()
  saveLocal('demo:essays', [{ id, title, theme }, ...readLocal<Essay[]>('demo:essays', [])])
  return id
}

export async function saveEssayVersion(demo: boolean, id: string, number: number, body: string) {
  const version = { essay_id: id, version_number: number, body }
  if (!demo) { data(await client().from('essay_versions').insert(version)); return }
  saveLocal('demo:versions', [{ ...version, id: crypto.randomUUID() }, ...readLocal<EssayVersion[]>('demo:versions', [])])
}

type DiagnosticRow = { question_position: number; question_id: string; prompt: string; option_id: string; option_position: number;
  option_body: string; selected_option_id: string | null }
export async function diagnostic(user: string, mode: Mode) {
  const current = data<{ id: string } | null>(await client().from('diagnostics').select('id').eq('student_id', user)
    .eq('study_mode', mode).eq('status', 'in_progress').order('started_at', { ascending: false }).limit(1).maybeSingle())
  if (!current) {
    const previous = data<{ id: string; completed_at: string } | null>(await client().from('diagnostics')
      .select('id,completed_at').eq('student_id', user).eq('study_mode', mode).eq('status', 'completed')
      .order('completed_at', { ascending: false }).limit(1).maybeSingle())
    return previous ? { id: previous.id, completedAt: previous.completed_at, questions: [] } : null
  }
  const rows = data<DiagnosticRow[]>(await client().rpc('get_diagnostic_questions', { p_diagnostic_id: current.id }))
  const ids = [...new Set(rows.map(row => row.question_id))]
  const questions = ids.map(id => {
    const group = rows.filter(row => row.question_id === id)
    return { id, prompt: group[0].prompt, position: group[0].question_position, chosen: group[0].selected_option_id,
      options: group.map(row => ({ id: row.option_id, body: row.option_body, position: row.option_position })).sort((a, b) => a.position - b.position) }
  }).sort((a, b) => a.position - b.position)
  return { id: current.id, completedAt: null, questions }
}

export async function answerDiagnostic(id: string, question: string, option: string) {
  data(await client().rpc('submit_diagnostic_answer', { p_diagnostic_id: id, p_question_id: question, p_selected_option_id: option }))
}

export async function completeDiagnostic(id: string) {
  data(await client().rpc('complete_diagnostic', { p_diagnostic_id: id }))
}

export async function canManageCatalog() {
  const approval = await client().rpc('get_catalog_audit', { p_kind: 'content', p_item_id: '00000000-0000-0000-0000-000000000000' })
  if (approval.error?.code === '42501') return false
  if (approval.error) throw new Error('Não foi possível verificar o acesso editorial.')
  return true
}

export async function editorialCatalog(demo: boolean) {
  if (demo) return { content: demoEditorialContents(), questions: [], topics: (await taxonomy(true)).topics }
  if (!await canManageCatalog()) return null
  const [content, questions, labels] = await Promise.all([
    client().from('contents').select('id,topic_id,title,slug,body,study_mode,status,learning_level,content_kind').order('created_at', { ascending: false }).limit(30),
    client().from('questions').select('id,prompt,status,purpose,study_mode').order('created_at', { ascending: false }).limit(30),
    taxonomy(false),
  ])
  return { content: data<EditorialContent[]>(content), topics: labels.topics,
    questions: data<{ id: string; prompt: string; status: EditorialStatus; purpose: string; study_mode: Mode }[]>(questions) }
}

type ContentInput = Pick<EditorialContent, 'topic_id' | 'title' | 'body' | 'study_mode' | 'learning_level'>

export async function writeDraft(demo: boolean, fields: ContentInput, id?: string) {
  if (demo) {
    const all = demoEditorialContents()
    if (id) {
      if (!all.some(item => item.id === id && item.status === 'draft')) throw new Error('Rascunho indisponível.')
      saveDemoEditorialContents(all.map(item => item.id === id ? { ...item, ...fields } : item))
    } else {
      const slug = `aula-${crypto.randomUUID()}`
      saveDemoEditorialContents([{ ...fields, id: slug, slug, status: 'draft', content_kind: 'lesson' }, ...all])
    }
    return
  }
  const table = client().from('contents')
  const result = id ? table.update(fields).eq('id', id).eq('status', 'draft')
    : table.insert({ ...fields, slug: `aula-${crypto.randomUUID()}`, content_kind: 'lesson' })
  data(await result.select('id').single())
}

export async function advanceEditorial(demo: boolean, table: 'contents' | 'questions' | 'exam_notices' | 'essay_themes', id: string, status: EditorialStatus) {
  const next = editorialNext[status]
  if (demo) {
    const items = demoEditorialContents()
    if (table !== 'contents' || !items.some(item => item.id === id && item.status === status)) throw new Error('Item mudou durante a revisão.')
    saveDemoEditorialContents(items.map(item => item.id === id ? { ...item, status: next } : item))
    return
  }
  data(await client().from(table).update({ status: next }).eq('id', id).eq('status', status).select('id').single())
}
