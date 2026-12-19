// Shapes of the data our backend returns. Kept in step with backend/app/schemas.py.

export type ResumeProfile = {
  full_name: string | null
  headline: string | null
  years_experience: number | null
  skills: string[]
  roles: { title: string; company: string | null; period: string | null }[]
  projects: { name: string; summary: string; tech: string[] }[]
}

export type Resume = {
  id: string
  filename: string
  profile: ResumeProfile
  confirmed: boolean
  created_at: string
}

export type JobRequirements = {
  title: string
  company: string | null
  seniority: string | null
  must_have: string[]
  nice_to_have: string[]
}

export type Job = { id: string; requirements: JobRequirements; created_at: string }

/** One resume or job with its full text, used for previews. */
export type ResumeDetail = Resume & { text: string }
export type JobDetail = Job & { jd_text: string }

type SkillCoverage = { covered: string[]; missing: string[] }
export type Coverage = { must_have: SkillCoverage; nice_to_have: SkillCoverage }

export type Voice = { voice_id: string; name: string; description: string; preview_url: string }

export type PresetCompany = { id: string; company: string; roles: string[] }

export type InterviewSettings = {
  kind: 'technical' | 'behavioural' | 'mixed'
  duration_minutes: 3 | 5
  difficulty: 'warm-up' | 'standard' | 'tough'
  mode: 'voice' | 'text'
  voice_id: string | null
  preset_company?: string | null
  preset_role?: string | null
  include_behavioural?: boolean
}

export type Interview = {
  id: string
  resume_id: string | null
  job_id: string | null
  settings: InterviewSettings
  status: string
  created_at: string
}

export type Turn = {
  id: string
  speaker: 'interviewer' | 'candidate'
  kind: string
  question_index: number
  text: string
}

export type InterviewSession = {
  interview: Interview
  turns: Turn[]
  seconds_left: number
  elapsed_seconds: number
  question_seconds_left: number
  voice: 'elevenlabs' | 'browser' | 'none'
}

export type AnswerReply = { turn: Turn; done: boolean }

export type Scores = { relevance: number; specificity: number; structure: number }

export type QuestionReport = {
  question: string
  status: 'answered' | 'skipped' | 'not_reached'
  exchange: { speaker: 'interviewer' | 'candidate'; text: string }[]
  scores: Scores | null
  went_well: string | null
  to_improve: string | null
  evidence: string[]
  strong_answer: string
}

export type DeliverySummary = {
  words?: number
  pace?: number | null
  fillers?: number
  fillers_per_100?: number
  long_pauses?: number
  average_start_delay?: number
  in_frame?: number
  facing_screen?: number
  tips: string[]
}

export type Report = {
  role: string
  summary: string
  overall: number | null
  top_fixes: string[]
  practice_plan: string[]
  questions: QuestionReport[]
  delivery: DeliverySummary | null
  typed: boolean
}

export type InterviewSummary = {
  id: string
  status: 'ready' | 'live' | 'completed'
  created_at: string
  settings: InterviewSettings
  role: string | null
  company: string | null
  overall: number | null
  scores: Scores | null
}
