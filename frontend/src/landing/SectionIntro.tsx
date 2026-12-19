import { Reveal } from '../components/Reveal'
import { TextReveal } from '../components/TextReveal'
import { eyebrow, sectionText, sectionTitle } from './styles'

/** The label, heading and short intro that open each landing section. */
export function SectionIntro({ label, title, text, centered = false }: { label: string; title: string; text: string; centered?: boolean }) {
  return (
    <div className={centered ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'}>
      <Reveal>
        <p className={eyebrow}>{label}</p>
      </Reveal>
      <h2 className={`${sectionTitle} mt-4`}>
        <TextReveal text={title} delay={0.1} />
      </h2>
      <Reveal delay={0.3}>
        <p className={`${sectionText} ${centered ? 'mx-auto' : ''} max-w-[34em]`}>{text}</p>
      </Reveal>
    </div>
  )
}
