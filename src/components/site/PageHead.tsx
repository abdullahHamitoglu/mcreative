/** Dark title band that opens every inner page, under the transparent header. */
export function PageHead({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <section className="sec dark page-head">
      <div className="container">
        <div className="copy tight">
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="on-dark page-title">{title}</h1>
          {subtitle && <p className="sub">{subtitle}</p>}
        </div>
      </div>
    </section>
  )
}
