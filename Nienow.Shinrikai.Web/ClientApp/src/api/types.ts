export type Jlpt = 'None' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1'
export type Role = 'Administrator' | 'Teacher' | 'Student'

export const LEVELS: Jlpt[] = ['N5', 'N4', 'N3', 'N2', 'N1']

export interface UserInfo {
  id: number
  login: string
  name: string
  jlpt: Jlpt
  role: Role
  /** Pode ver conteúdo sensível: 18 anos ou mais pela data de nascimento e não pediu para ocultá-lo. */
  seesSensitive: boolean
}

export interface AuthenticatedUser {
  token: string
  expiresAt: string
  user: UserInfo
}

/** GET /api/profile (usuário logado) e GET /api/users (manutenção pelo administrador). */
export interface UserProfile {
  id: number
  login: string
  name: string | null
  email: string | null
  sex: 'Male' | 'Female'
  birthday: string | null
  profession: string | null
  otherLanguages: string | null
  jlpt: Jlpt
  role: Role
  /** Data do cadastro (só em GET /api/users; nula para usuários antigos sem nenhuma interação). */
  created?: string | null
  /** Exclusão lógica (só em GET /api/users): preenchida, o usuário não entra no sistema. */
  deleted?: string | null
  /** O próprio usuário pediu para ocultar o conteúdo sensível, mesmo sendo adulto. */
  hidesSensitive: boolean
  /** O administrador ocultou o conteúdo sensível deste usuário; ele não pode reativá-lo no perfil. */
  sensitiveBlocked: boolean
}

export interface ProfileUpdateResult {
  message: string | null
  user: UserInfo
}

export interface Response {
  ok: boolean
  message?: string
}

/** Criatura que uma modalidade de estudo desafia (escolhida pelo professor). */
export interface BattleSetting {
  modality: string
  creature: string
}

/** O que o administrador definiu para uma criatura, com efeito para todos. Sem order, vai depois das ordenadas. */
export interface CreatureSetting {
  id: string
  forTeachers: boolean
  order: number | null
}

/**
 * Resposta à derrota de uma criatura: a medalha só sai com o conteúdo dominado, sem palavra por responder (unseen) nem
 * pendente em "Refazer erradas" (pending).
 */
export interface Mastery {
  unseen: number
  pending: number
  mastered: boolean
}

/** Criatura derrotada com o conteúdo dominado: quantas vezes e quando foi a primeira. */
export interface Victory {
  creature: string
  count: number
  first: string
}

export interface Subject {
  id: number
  name: string
}

// ---- Vocabulário / Transcrição ----

export interface VocabularyItem {
  wordId: number
  prompt: string
  /** Leitura em kana mostrada sobre o kanji (furigana), quando o enunciado está em kanji. */
  reading?: string | null
  /** Só na variante de múltipla escolha (variação de páginas). */
  options?: string[] | null
}

/** Variação de páginas devolvida com a sessão de vocabulário. */
export interface VocabularyVariation {
  apt: boolean
  multipleChoice: boolean
}

export interface VocabularyResult {
  wordId: number
  prompt: string
  answer: string | null
  wrong: boolean
  expected: string[]
  /** Significado da resposta errada, quando ela é a resposta certa de outra palavra do assunto. */
  meaning?: string | null
}

export interface Word {
  id: number
  kana: string
  romaji: string
  subjectID1: number
  subjectID2: number
  subjectID3: number
  subject1?: string | null
  subject2?: string | null
  subject3?: string | null
  word1?: string | null
  word2?: string | null
  word3?: string | null
  kanjiWord1?: string | null
  kanjiWord2?: string | null
  kanjiWord3?: string | null
  hasImage1: boolean
  hasImage2: boolean
  hasImage3: boolean
  hasAudio1: boolean
  hasAudio2: boolean
  hasAudio3: boolean
}

// ---- Kanji ----

export interface KanjiItem {
  kanjiId: number
  kanji: string
  inputs: number
}

export interface KanjiResult {
  kanjiId: number
  kanji: string
  answers: (string | null)[]
  wrongInputs: boolean[]
  wrong: boolean
  expected: string[]
  /** Significado da resposta errada, quando ela é a resposta certa de outra palavra do assunto. */
  meaning?: string | null
  required: string[]
}

export interface ReadingWord {
  word: string
  kana: string
  level: string
}

export interface ReadingLevelInfo {
  reading: string
  romaji: string | null
  requiredFrom: string | null
  words: ReadingWord[]
}

export interface UnalignedWord {
  word: string
  kana: string
  missingKanji: string[]
}

export interface KanjiReadingReport {
  kanji: string
  readings: ReadingLevelInfo[]
  unaligned: UnalignedWord[]
}

export interface Kanji {
  id: number
  kanjiLetter: string
  kana: string
  romaji: string
  info: string | null
  jlpt: string | null
  hasImage: boolean
}

// ---- Gramática / Texto ----

/** Anotação adaptativa (EStudyStatus): situação do aluno no conteúdo. */
export type StudyStatus = 'Locked' | 'New' | 'Studied' | 'Review' | 'Mastered'

export interface ContentListItem {
  id: number
  title: string
  level: Jlpt
  hasEnoughLevel: boolean
  hasExercises: boolean
  status: StudyStatus
}

export interface ContentGroup {
  level: Jlpt
  items: ContentListItem[]
}

export interface Grammar {
  index: number
  title: string
  level: Jlpt
  body: string
  requisites: number[]
}

export interface GrammarRequisites {
  levelTooHigh: boolean
  message: string
  requisites: string[]
}

export interface GrammarSummary {
  id: number
  title: string
}

// ---- Exercícios ----

export interface ExerciseQuestion {
  id: number
  question: string
  options: { value: number; text: string }[]
}

export interface Exercise {
  id: number
  grammarId: number
  textId: number
  question: string
  option1: string
  option2: string
  option3: string
  option4: string
  rightAnswer: number
  level: Jlpt
}

// ---- Dicionário ----

export type SearchType = 'General' | 'Japanese' | 'Portuguese'

export interface SearchResult {
  term: string
  results: { foundTerm: string; word: Word }[]
}

/** GET /api/usage (só administradores): uso de uma tela (action nulo) ou de uma função dela. */
export interface UsageCount {
  screen: string
  action: string | null
  interactions: number
  users: number
  sessions: number
}

export interface DailyUsage {
  day: string
  interactions: number
  users: number
}

/** Telas e funções da mais usada para a menos; dias só os que tiveram interação, em ordem. */
export interface UsageReport {
  interactions: number
  users: number
  sessions: number
  screens: UsageCount[]
  actions: UsageCount[]
  days: DailyUsage[]
}
