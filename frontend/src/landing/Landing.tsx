import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { primaryButton } from '../components/styles'
import { Curriculum } from './Curriculum'
import { Hero } from './Hero'
import { HowItWorks } from './HowItWorks'
import { Listens } from './Listens'
import { PrivacyStatement } from './PrivacyStatement'
import { QuestionTicker } from './QuestionTicker'
import { ReportCard } from './ReportCard'

function FinalCall() {
  return (
    <section className="grid-paper border-t border-line">
      <Reveal className="mx-auto max-w-4xl px-6 py-36 text-center">
        <h2 className="text-[clamp(40px,5.4vw,76px)] leading-[0.98] font-extrabold tracking-[-0.045em]">
          Your next interview starts with this one.
        </h2>
        <Link to="/signup" className={`${primaryButton} mt-12 px-8 py-4 text-base`}>Start a practice interview</Link>
      </Reveal>
    </section>
  )
}

export default function Landing() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <QuestionTicker />
        <Listens />
        <Curriculum />
        <HowItWorks />
        <ReportCard />
        <PrivacyStatement />
        <FinalCall />
      </main>
      <SiteFooter />
    </>
  )
}
