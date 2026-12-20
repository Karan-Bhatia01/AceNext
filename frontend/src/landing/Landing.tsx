import { Link } from 'react-router-dom'
import { PageSheet } from '../components/PageSheet'
import { Reveal } from '../components/Reveal'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { primaryButton } from '../components/styles'
import { TextReveal } from '../components/TextReveal'
import { Curriculum } from './Curriculum'
import { Hero } from './Hero'
import { HowItWorks } from './HowItWorks'
import { Listens } from './Listens'
import { PrivacyStatement } from './PrivacyStatement'
import { QuestionTicker } from './QuestionTicker'
import { ReportCard } from './ReportCard'

function FinalCall() {
  return (
    <section className="grid-paper relative overflow-hidden border-t border-line">
      <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[720px] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-[110px]" />
      <div className="relative mx-auto max-w-4xl px-6 py-36 text-center">
        <h2 className="text-[clamp(40px,5.4vw,76px)] leading-[0.98] font-extrabold tracking-[-0.045em]">
          <TextReveal text="Your next interview starts with this one." />
        </h2>
        <Reveal delay={0.45}>
          <Link to="/signup" className={`${primaryButton} mt-12 px-8 py-4 text-base`}>Start a practice interview</Link>
        </Reveal>
      </div>
    </section>
  )
}

export default function Landing() {
  return (
    <>
      <PageSheet>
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
      </PageSheet>
      <SiteFooter />
    </>
  )
}
