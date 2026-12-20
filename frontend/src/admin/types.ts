// Mirrors backend/app/admin/schemas.py.

export type Company = { id: string; name: string; questions: number }

export type Difficulty = 'easy' | 'medium' | 'hard'

export type Draft = {
  company_id: string
  role: string
  category: string
  difficulty: Difficulty
  question: string
  answer: string
  explanation: string
}

export type Question = Draft & {
  id: string
  company: string
  publish_at: string | null
  created_at: string
  status: 'draft' | 'scheduled' | 'published'
}

export type ScheduledQuestion = { id: string; company: string; role: string; category: string; publish_at: string }

export type Notice = { id: string; message: string; created_at: string }

export type User = {
  id: string
  email: string | null
  full_name: string | null
  created_at: string
  is_admin: boolean
  suspended: boolean
  subscribed: boolean
  interviews: number
  last_active: string | null
  average_score: number | null
}

export type UserInterview = {
  id: string
  status: string
  created_at: string
  role: string | null
  company: string | null
  overall: number | null
}

export type AuditEntry = {
  id: number
  action: string
  target: string
  target_label: string | null
  actor: string
  actor_name: string | null
  created_at: string
}

export type IssueStatus = 'open' | 'in progress' | 'resolved'

export type IssueGroup = {
  category: string
  severity: string
  message: string
  status: IssueStatus
  count: number
  first_seen: string
  last_seen: string
}

export type Totals = {
  users: number
  registrations: number
  published: number
  reveals: number
  interviews: number
  completed: number
  active: number
  score: number | null
}

export type NamedCount = { name: string | null; count: number }

export type Analytics = {
  totals: Totals
  previous: Totals
  daily: { day: string; count: number }[]
  types: NamedCount[]
  engagement: NamedCount[]
  usage: { provider: string; unit: string; calls: number; units: number; usd: number | null }[]
}

export type ServiceHealth = { name: string; status: 'ok' | 'warning' | 'down' | 'off'; detail: string }

export type Campaign = {
  id: string
  subject: string
  body: string
  created_at: string
  total: number
  queued: number
  accepted: number
  failed: number
  skipped: number
}

export type Delivery = {
  id: string
  user_id: string | null
  email: string | null
  status: string
  provider_id: string | null
  provider_event: string | null
  attempts: number
  updated_at: string
}

export type MailStatus = { configured: boolean; sender_running: boolean; queued: number; last_sent_at: string | null }
