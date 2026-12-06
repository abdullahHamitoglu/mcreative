import type { CSSProperties } from 'react'
import Link from 'next/link'
import type { Dictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/locales'
import type { ImageData } from '@/lib/payload-helpers'
import type { ProjectCardData } from '@/lib/projects'
import type { HomeData } from '@/lib/site-data'
import { isLatinOnly } from '@/lib/text'
import { ContactForm } from './ContactForm'
import { CtaLink } from './CtaLink'
import { Heading, Stretched } from './Heading'
import { CARD_ICONS, CheckIcon } from './icons'
import { ProjectCard } from './ProjectCard'

const delay = (i: number) => ({ '--i': i }) as CSSProperties

function Eyebrow({ text }: { text: string }) {
  return <span className={`eyebrow${isLatinOnly(text) ? ' latin' : ''}`}>{text}</span>
}

/** The approved 3D artwork (1x/2x), or the image an editor uploaded instead. */
function Artwork({
  custom,
  name,
  widths,
  width,
  height,
  sizes,
  alt,
  priority = false,
}: {
  custom?: ImageData
  name: string
  widths: [number, number]
  width: number
  height: number
  sizes: string
  alt: string
  priority?: boolean
}) {
  const base = `/assets/brand/${name}`
  const source = custom
    ? { src: custom.url, width: custom.width, height: custom.height, alt: custom.alt }
    : { src: `${base}@1x.webp`, srcSet: `${base}@1x.webp ${widths[0]}w, ${base}@2x.webp ${widths[1]}w`, sizes, width, height, alt }
  return (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img {...source} decoding="async" {...(priority ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
  )
}

export function Hero({ data, image }: { data: HomeData['hero']; image?: ImageData }) {
  return (
    <section id="hero" className="sec dark">
      <div className="container two-col">
        <div className="copy">
          <Eyebrow text={data.eyebrow} />
          <Heading as="h1" className="on-dark" title={data.title} highlight={data.highlight} highlightClass="kw-blue" />
          <p className="sub">{data.subtitle}</p>
          <div className="btn-row">
            <CtaLink href="#contact" topic="idea" className="btn btn-primary">
              {data.primaryCta}
            </CtaLink>
            <a href="#how" className="btn btn-ghost">
              {data.secondaryCta}
            </a>
          </div>
        </div>
        <div className="visual">
          <div className="hero-visual">
            <div className="glow" aria-hidden="true" />
            <div className="float">
              <Artwork
                custom={image}
                name="hero-glass-hand"
                widths={[576, 979]}
                width={576}
                height={720}
                sizes="(max-width:640px) 300px, (max-width:1024px) 380px, 460px"
                alt={data.imageAlt}
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Partner({ data }: { data: HomeData['partner'] }) {
  return (
    <section id="partner" className="sec light">
      <div className="container stack">
        <div className="sec-head reveal">
          <Eyebrow text={data.eyebrow} />
          <Heading title={data.title} highlight={data.highlight} highlightClass="kw-grad" />
          <p className="sub">{data.subtitle}</p>
        </div>
        <div className="cards c3">
          {data.cards.map((card, i) => (
            <article key={i} className="card-light reveal" style={delay(i)}>
              <div className="icon-box">{CARD_ICONS[card.icon] ?? CARD_ICONS.layers}</div>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Ai({ data, image }: { data: HomeData['ai']; image?: ImageData }) {
  return (
    <section id="ai" className="sec light">
      <div className="container two-col">
        <div className="copy reveal">
          <Eyebrow text={data.eyebrow} />
          <Heading title={data.title} highlight={data.highlight} highlightClass="kw-grad" />
          <p className="sub">{data.subtitle}</p>
          <p className="p lede">{data.lede}</p>
          <ul className="check-list">
            {data.points.map((point, i) => (
              <li key={i}>
                <span className="check" aria-hidden="true">
                  <CheckIcon />
                </span>
                <span>{point.text}</span>
              </li>
            ))}
          </ul>
          <div className="btn-row">
            <CtaLink href="#contact" topic="ai" className="btn btn-primary">
              {data.cta}
            </CtaLink>
          </div>
        </div>
        <div className="visual reveal" style={delay(1)}>
          <div className="media">
            <Artwork
              custom={image}
              name="ai-glass-chip"
              widths={[720, 1440]}
              width={720}
              height={523}
              sizes="(max-width:640px) 342px, (max-width:1024px) 480px, 480px"
              alt={data.imageAlt}
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export function Vibe({ data, image }: { data: HomeData['vibe']; image?: ImageData }) {
  return (
    <section id="vibe" className="sec blue">
      <div className="container two-col">
        <div className="copy reveal">
          <Eyebrow text={data.eyebrow} />
          <Heading title={data.title} highlight={data.highlight} highlightClass={isLatinOnly(data.highlight) ? 'latin nowrap' : 'nowrap'} />
          <p className="sub">{data.subtitle}</p>
          <div className="price-row">
            <span className="lead">{data.priceLead}</span>
            <span className="price-pill">{data.price}</span>
          </div>
          <div className="pills">
            {data.pills.map((pill, i) => (
              <span key={i} className="pill">
                {pill.label}
              </span>
            ))}
            <span className="free-word">
              <Stretched text={data.freeWord} />
            </span>
          </div>
          <p className="note">{data.note}</p>
          <div className="btn-row">
            <CtaLink href="#contact" topic="vibe" className="btn btn-lime">
              {data.cta}
            </CtaLink>
          </div>
        </div>
        <div className="visual reveal" style={delay(1)}>
          <div className="media">
            <Artwork
              custom={image}
              name="vibe-launch-stack"
              widths={[480, 810]}
              width={480}
              height={776}
              sizes="(max-width:640px) 280px, 380px"
              alt={data.imageAlt}
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export function Work({
  data,
  projects,
  locale,
  dict,
}: {
  data: HomeData['work']
  projects: ProjectCardData[]
  locale: Locale
  dict: Dictionary['projects']
}) {
  if (!projects.length) return null
  return (
    <section id="work" className="sec light" aria-labelledby="work-title">
      <div className="container stack">
        <div className="sec-head reveal">
          <Eyebrow text={data.eyebrow} />
          <h2 id="work-title">{data.title}</h2>
          <p className="sub">{data.subtitle}</p>
        </div>
        <div className="proj-grid">
          {projects.map((p, i) => (
            <ProjectCard key={p.slug} project={p} index={i} locale={locale} dict={dict} />
          ))}
        </div>
        <div className="btn-row work-cta reveal">
          <Link href={`/${locale}/projects`} className="btn btn-primary">
            {data.cta}
          </Link>
        </div>
      </div>
    </section>
  )
}

export function How({ data }: { data: HomeData['how'] }) {
  return (
    <section id="how" className="sec dark">
      <div className="container stack">
        <div className="sec-head reveal">
          <Eyebrow text={data.eyebrow} />
          <Heading title={data.title} highlight={data.highlight} highlightClass="kw-blue" />
        </div>
        <div className="cards c4">
          {data.steps.map((step, i) => (
            <article key={i} className="card-dark reveal" style={delay(i)}>
              <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Contact({
  data,
  price,
  locale,
  dict,
}: {
  data: HomeData['contact']
  price: string
  locale: Locale
  dict: Dictionary['form']
}) {
  return (
    <section id="contact" className="sec light">
      <div className="container two-col" style={{ alignItems: 'start' }}>
        <div className="copy span5 reveal">
          <Eyebrow text={data.eyebrow} />
          <Heading title={data.title} highlight={data.highlight} highlightClass="kw-grad" />
          <p className="sub">{data.subtitle}</p>
        </div>
        <div className="span7 reveal" style={delay(1)}>
          <ContactForm dict={dict} locale={locale} price={price} />
        </div>
      </div>
    </section>
  )
}
