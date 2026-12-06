export type Mode = 'enem' | 'concursos'
export type Routine = { mode: Mode; goal: string; minutes: number; days: number }
export type Profile = { id: string; display_name: string; created_at?: string }
export type Subject = { id: string; name: string }
export type Lesson = { id: string; topic_id: string; title: string; body: string | null; learning_level: string; content_kind: string }
export type Question = { id: string; topic_id: string; prompt: string; difficulty_label: string | null; options: Choice[] }
export type Choice = { id: string; body: string; position: number }
export type Attempt = { id: string; question_id: string; is_correct: boolean; answered_at: string }
export type Plan = { id: string; title: string }
export type Task = { id: string; subject_id: string; scheduled_at: string; estimated_minutes: number; status: string }
export type StudySession = { id: string; plan_item_id: string | null; started_at: string; ended_at: string | null }
export type Essay = { id: string; title: string; theme: string | null }
export type EssayVersion = { id: string; essay_id: string; version_number: number; body: string }

const subjects: Subject[] = [
  { id: 'mat', name: 'Matemática' }, { id: 'lin', name: 'Linguagens' },
  { id: 'hum', name: 'Ciências Humanas' }, { id: 'adm', name: 'Administração Pública' },
]

type DemoLesson = { id: string; topic_id: string; study_mode: Mode; title: string; body: string }
type DemoQuestion = { id: string; topic_id: string; study_mode: Mode; prompt: string; choices: string[]; correct: number; explanation: string }

const lessons: DemoLesson[] = [
  { id: 'percentuais', topic_id: 'mat', study_mode: 'enem', title: 'Porcentagem no cotidiano', body: 'Porcentagem indica uma razão de denominador 100. Para calcular 15% de 240, multiplique 240 por 0,15. O resultado é 36.\n\nEm uma promoção de 15% em um produto de R$ 240, o preço final fica em R$ 204. Se houver dois descontos seguidos, cada um deve ser calculado sobre o valor já atualizado.' },
  { id: 'leitura', topic_id: 'lin', study_mode: 'enem', title: 'Tese e argumentos', body: 'A tese expressa a posição defendida pelo autor. Os argumentos são as razões e evidências apresentadas para sustentá-la.\n\nAo ler um artigo, identifique a ideia central e pergunte como cada parágrafo contribui para defendê-la.' },
  { id: 'territorio', topic_id: 'hum', study_mode: 'enem', title: 'Cidade e mobilidade urbana', body: 'Mobilidade urbana envolve as condições de deslocamento das pessoas na cidade. Tempo, custo e acessibilidade afetam as oportunidades de estudo, trabalho e lazer.\n\nCompare propostas de transporte coletivo e deslocamento a pé observando quem se beneficia de cada mudança e quais barreiras permanecem.' },
  { id: 'conectivos', topic_id: 'lin', study_mode: 'concursos', title: 'Sentido dos conectivos', body: 'Conectivos estabelecem relações entre trechos. “Portanto” indica conclusão, enquanto “porém” indica oposição.\n\nAntes de substituir um conectivo, confira se o novo termo conserva a relação de sentido entre as orações.' },
  { id: 'principios', topic_id: 'adm', study_mode: 'concursos', title: 'Princípios da administração pública', body: 'Legalidade, impessoalidade, moralidade, publicidade e eficiência orientam a administração pública.\n\nA impessoalidade pede que decisões sejam guiadas pelo interesse público e por critérios objetivos, sem favorecer pessoas por vínculos particulares.' },
  { id: 'proporcao', topic_id: 'mat', study_mode: 'concursos', title: 'Razão e proporção', body: 'Grandezas diretamente proporcionais mantêm constante a razão entre si. Se três itens custam R$ 24 ao mesmo preço unitário, seis custam R$ 48.\n\nVerifique as unidades antes de comparar os valores.' },
  { id: 'graficos', topic_id: 'graf', study_mode: 'enem', title: 'Leitura de gráficos e escalas', body: 'Antes de comparar barras ou linhas, leia o título, as unidades e a escala dos eixos. Um eixo vertical que começa acima de zero pode ampliar visualmente diferenças pequenas.\n\nSe um indicador cresce de 40 para 50, a variação absoluta é 10 unidades e a relativa é de 25% em relação ao valor inicial.' },
  { id: 'argumentacao', topic_id: 'arg', study_mode: 'enem', title: 'Evidência e opinião na argumentação', body: 'Uma opinião precisa de razões que a sustentem. Uma evidência ajuda quando é verificável e se relaciona diretamente à conclusão.\n\nPara revisar um parágrafo, destaque a afirmação principal e marque o dado, o exemplo ou a comparação usados para justificá-la. Explique a ligação entre os dois.' },
  { id: 'inferencia', topic_id: 'inf', study_mode: 'concursos', title: 'Inferência em interpretação de textos', body: 'Uma inferência é uma conclusão que o texto permite sustentar mesmo sem enunciá-la diretamente. Localize as pistas que justificam a leitura e descarte alternativas que dependam de informações externas.\n\nEm “Ainda não chegou”, a palavra “ainda” sugere que a chegada era esperada.' },
  { id: 'unidades', topic_id: 'unid', study_mode: 'concursos', title: 'Conversão de unidades em problemas', body: 'Converta as medidas para a mesma unidade antes de comparar ou somar. Por exemplo, 2 h e 15 min equivalem a 135 minutos, pois cada hora tem 60 minutos.\n\nEm questões de ritmo, escreva a unidade de cada grandeza junto ao número. Isso ajuda a identificar se a resposta deve estar em minutos, horas ou unidades por hora.' },
]

const questions: DemoQuestion[] = [
  { id: 'p1', topic_id: 'mat', study_mode: 'enem', prompt: 'Um livro custa R$ 120 e recebe um desconto de 25%. Qual é o preço após o desconto?', choices: ['R$ 30', 'R$ 75', 'R$ 90', 'R$ 95'], correct: 2, explanation: 'O desconto é 120 × 0,25 = R$ 30. Subtraindo o desconto, o preço final é R$ 90.' },
  { id: 'p2', topic_id: 'lin', study_mode: 'enem', prompt: 'Em um texto de opinião, qual é a função da tese?', choices: ['Apresentar a posição que será defendida.', 'Repetir o título do texto.', 'Enumerar todas as fontes consultadas.', 'Indicar apenas o momento em que o texto foi escrito.'], correct: 0, explanation: 'A tese é a posição central sustentada pelos argumentos do texto.' },
  { id: 'p3', topic_id: 'hum', study_mode: 'enem', prompt: 'Qual ação facilita o deslocamento de pessoas com mobilidade reduzida?', choices: ['Reduzir calçadas.', 'Criar travessias acessíveis e rotas com rampas.', 'Eliminar pontos próximos aos serviços.', 'Aumentar o desnível das travessias.'], correct: 1, explanation: 'Rotas acessíveis reduzem barreiras físicas nos deslocamentos.' },
  { id: 'p4', topic_id: 'lin', study_mode: 'concursos', prompt: 'Em “Estudou bastante, portanto conseguiu avançar”, qual relação o conectivo expressa?', choices: ['Condição', 'Oposição', 'Tempo', 'Conclusão'], correct: 3, explanation: '“Portanto” introduz uma conclusão decorrente da primeira oração.' },
  { id: 'p5', topic_id: 'adm', study_mode: 'concursos', prompt: 'Qual princípio orienta a adoção de critérios objetivos para evitar favorecimentos?', choices: ['Impessoalidade', 'Publicidade', 'Continuidade', 'Hierarquia'], correct: 0, explanation: 'A impessoalidade direciona a atuação ao interesse público e evita favorecimentos particulares.' },
  { id: 'p6', topic_id: 'mat', study_mode: 'concursos', prompt: 'Se 4 cadernos custam R$ 32, quanto custam 7 cadernos pelo mesmo preço unitário?', choices: ['R$ 44', 'R$ 48', 'R$ 56', 'R$ 64'], correct: 2, explanation: 'Cada caderno custa R$ 8. Sete cadernos custam 7 × 8 = R$ 56.' },
]

export const modeName: Record<Mode, string> = { enem: 'ENEM', concursos: 'Concursos' }
export const defaultRoutine: Routine = { mode: 'enem', goal: '', minutes: 30, days: 5 }
export function validRoutine(value: unknown): value is Routine {
  if (!value || typeof value !== 'object') return false
  const { mode, goal, minutes, days } = value as Partial<Routine>
  return (mode === 'enem' || mode === 'concursos') && typeof goal === 'string' && goal.length <= 100 &&
    typeof minutes === 'number' && Number.isInteger(minutes) && minutes >= 5 && minutes <= 480 &&
    typeof days === 'number' && Number.isInteger(days) && days >= 1 && days <= 7
}
export const demoSubjects = subjects
export const demoTopics = [
  ...subjects.map(subject => ({ ...subject, subject_id: subject.id })),
  { id: 'graf', name: 'Gráficos e escalas', subject_id: 'mat' },
  { id: 'arg', name: 'Argumentação', subject_id: 'lin' },
  { id: 'inf', name: 'Inferência textual', subject_id: 'lin' },
  { id: 'unid', name: 'Unidades de medida', subject_id: 'mat' },
]
export const demoLessons = (mode: Mode): Lesson[] => lessons.filter(item => item.study_mode === mode)
  .map(item => ({ ...item, learning_level: 'basic', content_kind: 'lesson' }))
export const demoQuestions = (mode: Mode): Question[] => questions.filter(item => item.study_mode === mode)
  .map(({ id, topic_id, prompt, choices }) => ({ id, topic_id, prompt, difficulty_label: 'Básico',
    options: choices.map((body, index) => ({ id: `${id}-${index}`, body, position: index + 1 })) }))
export const demoAnswer = (id: string, choice: string) => {
  const item = questions.find(question => question.id === id)
  if (!item || !item.choices.some((_, index) => choice === `${id}-${index}`)) throw new Error('Resposta indisponível.')
  return { is_correct: choice === `${id}-${item.correct}`, explanation: item.explanation }
}

export function readLocal<T>(key: string, fallback: T): T {
  try {
    const data = localStorage.getItem(`lumina:${key}`)
    return data === null ? fallback : JSON.parse(data) as T
  } catch { return fallback }
}

export function saveLocal<T>(key: string, value: T) {
  localStorage.setItem(`lumina:${key}`, JSON.stringify(value))
}

export const formatDate = (value: string) => new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
}).format(new Date(value))

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
