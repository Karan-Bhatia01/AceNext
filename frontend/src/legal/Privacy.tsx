import { Link } from 'react-router-dom'
import { LegalPage } from './LegalPage'

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This policy explains what AceNext collects, why, who processes it for us, and how you can see or delete it.
        AceNext is operated by [LEGAL ENTITY NAME], India. Contact: [CONTACT EMAIL].
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your email address, your name, and when you accepted these terms.</li>
        <li><strong>Resumes:</strong> the file you upload and the text we extract from it, including the profile you confirm.</li>
        <li><strong>Job descriptions</strong> you paste in, and the requirements we extract from them.</li>
        <li><strong>Interviews:</strong> the questions asked, the text transcript of your answers, and your report. We don't store audio recordings of your voice.</li>
        <li><strong>Delivery measurements:</strong> your speaking pace, pauses and filler words, and, if your camera is on, how often you faced the screen and stayed in frame. Camera measures are calculated in your browser. Your camera video is never uploaded or stored.</li>
      </ul>

      <h2>Why we use it</h2>
      <p>
        Only to run the service: to plan interview questions from your resume and the job, to conduct the interview, and
        to write your report. We do not sell your data, show ads, or use your data to train AI models.
      </p>

      <h2>Who processes it for us</h2>
      <ul>
        <li><strong>Supabase</strong> stores your account, data and files (servers in Singapore).</li>
        <li><strong>Groq</strong> processes the text of your resume, job description and answers to generate questions and feedback.</li>
        <li><strong>AssemblyAI</strong> converts your speech to text live, as you talk. Your audio is streamed to them for this and isn't stored by AceNext.</li>
        <li><strong>ElevenLabs</strong> turns the interviewer's text into speech. It receives the interviewer's words, not yours.</li>
        <li><strong>Render</strong> and <strong>Vercel</strong> host our server and website.</li>
      </ul>
      <p>Some of these providers process data outside India.</p>

      <h2>How long we keep it</h2>
      <p>
        Everything is kept until you delete it or delete your account. Deleting your account removes your profile,
        resumes, job descriptions, interview transcripts and reports.
      </p>

      <h2>Your rights</h2>
      <p>
        Under India's Digital Personal Data Protection Act, 2023 you can access, correct and erase your data, and raise a
        grievance. In your profile you can download all your data or delete your account, which removes your data and
        files permanently. For anything else, write to [CONTACT EMAIL].
      </p>

      <h2>Cookies and local storage</h2>
      <p>See the <Link to="/cookies">Cookie Policy</Link>.</p>

      <h2>Changes</h2>
      <p>If we change this policy in a way that matters, we will tell you in the app before it takes effect.</p>
    </LegalPage>
  )
}
