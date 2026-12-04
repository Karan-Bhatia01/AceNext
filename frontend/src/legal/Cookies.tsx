import { LegalPage } from './LegalPage'

export default function Cookies() {
  return (
    <LegalPage title="Cookie Policy">
      <p>
        AceNext does not use advertising or analytics cookies, and nothing tracks you across other websites. That is why
        you don't see a cookie banner.
      </p>

      <h2>What we store in your browser</h2>
      <p>We use your browser's local storage for two things the site needs to work:</p>
      <ul>
        <li><strong>Your sign-in session</strong>, so you stay signed in. It is removed when you sign out.</li>
        <li><strong>Your theme choice</strong> (light, dark or system), so the site looks the way you picked.</li>
      </ul>

      <h2>Changes</h2>
      <p>If we ever add analytics or any non-essential storage, we will ask for your consent first and update this page.</p>
    </LegalPage>
  )
}
