export const MIN_PASSWORD_LENGTH = 8

type SignUpValues = { name: string; email: string; password: string; acceptedTerms: boolean }

/** Returns the first problem with the sign-up form, or null when it's ready to send. */
export function validateSignUp({ name, email, password, acceptedTerms }: SignUpValues): string | null {
  if (!name.trim()) return 'Enter your name.'
  if (!/^\S+@\S+\.\S+$/.test(email)) return 'Enter a valid email address.'
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`
  if (!acceptedTerms) return 'Please accept the Terms and Privacy Policy to continue.'
  return null
}
