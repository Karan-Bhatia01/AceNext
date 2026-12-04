import { supabase } from './supabase'

export type Profile = {
  id: string
  email: string
  full_name: string | null
  terms_accepted_at: string | null
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** A message that's safe to show the user for any error thrown while calling the API. */
export function errorMessage(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
}

/** Calls our backend with the signed-in user's token. Throws ApiError with the server's message. */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await request(path, options)
  return response.status === 204 ? (undefined as T) : response.json()
}

/** Same as api(), for endpoints that return a file (like interviewer audio). */
export async function apiBlob(path: string): Promise<Blob> {
  return (await request(path)).blob()
}

async function request(path: string, options: RequestInit = {}): Promise<Response> {
  const { data } = await supabase.auth.getSession()
  const headers = new Headers(options.headers)
  if (data.session) headers.set('Authorization', `Bearer ${data.session.access_token}`)
  if (typeof options.body === 'string') headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${import.meta.env.VITE_API_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.")
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const detail = typeof body?.detail === 'string' ? body.detail : 'Something went wrong. Please try again.'
    throw new ApiError(response.status, detail)
  }
  return response
}
