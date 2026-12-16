import { isLocale, isRtl, LOCALES, type Locale } from '@/i18n/locales'
import { siteUrl } from '@/lib/site-url'

// The agent-instructions tool: a self-contained page whose logic runs only in the visitor's browser.
// Its script, data and styles live in /public/assets/tools/ai-agent-builder and use the site fonts.

export const dynamic = 'force-static'
export const dynamicParams = false

const ASSET_VERSION = '1'
const BASE = '/assets/tools/ai-agent-builder'

type Copy = {
  title: string
  description: string
  ogDescription: string
  skip: string
  noscript: string
  langNav: string
  article: string
}

const COPY: Record<Locale, Copy> = {
  ar: {
    title: 'صمّم تعليمات وكيلك | M Creative',
    description: 'أداة تعمل داخل متصفحك: اختر دوراً من خمسة، عبّئ الحقول أو عدّل مثالاً خيالياً، ثم انسخ تعليمات وكيل كاملة واختبرها بحالتين.',
    ogDescription: 'خمسة أدوار، حقول خاصة بكل دور، معاينة فورية، نسخ، واختباران جاهزان. بلا حساب ولا تخزين.',
    skip: 'تخطَّ إلى المحتوى',
    noscript: 'هذه الأداة تحتاج تفعيل JavaScript لتعمل داخل متصفحك.',
    langNav: 'اللغة',
    article: 'العودة إلى المقال',
  },
  en: {
    title: 'Design your agent’s instructions | M Creative',
    description: 'A tool that runs inside your browser: pick one of five roles, fill the fields or edit a fictional example, then copy complete agent instructions and try them with two cases.',
    ogDescription: 'Five roles, role-specific fields, live preview, copy, and two ready tests. No account, no storage.',
    skip: 'Skip to content',
    noscript: 'This tool needs JavaScript to run inside your browser.',
    langNav: 'Language',
    article: 'Back to the article',
  },
  tr: {
    title: 'Ajan talimatlarını tasarla | M Creative',
    description: 'Tarayıcının içinde çalışan bir araç: beş rolden birini seç, alanları doldur ya da kurgusal örneği düzenle; eksiksiz ajan talimatını kopyala ve iki durumla dene.',
    ogDescription: 'Beş rol, role özel alanlar, canlı önizleme, kopyalama ve iki hazır test. Hesap ve saklama yok.',
    skip: 'İçeriğe geç',
    noscript: 'Bu araç, tarayıcının içinde çalışmak için JavaScript gerektirir.',
    langNav: 'Dil',
    article: 'Makaleye dön',
  },
}

const LANG_LINKS: { locale: Locale; label: string }[] = [
  { locale: 'ar', label: 'العربية' },
  { locale: 'en', label: 'EN' },
  { locale: 'tr', label: 'TR' },
]

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

function render(locale: Locale): string {
  const c = COPY[locale]
  const origin = siteUrl()
  const url = (l: Locale) => new URL(`/${l}/tools/ai-agent-builder`, origin).href
  const alternates = LOCALES.map((l) => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join('\n')
  const ogLocale = { ar: 'ar_AR', en: 'en_US', tr: 'tr_TR' }[locale]
  const og = new URL('/assets/brand/og-image.jpg', origin).href
  const langs = LANG_LINKS.map(
    (l) => `<a data-lang="${l.locale}" lang="${l.locale}" hreflang="${l.locale}" href="/${l.locale}/tools/ai-agent-builder"${l.locale === locale ? ' aria-current="true"' : ''}>${l.label}</a>`,
  ).join('\n      ')

  return `<!doctype html>
<html lang="${locale}" dir="${isRtl(locale) ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.description)}">
<link rel="canonical" href="${url(locale)}">
${alternates}
<link rel="alternate" hreflang="x-default" href="${url('ar')}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="M Creative">
<meta property="og:title" content="${esc(c.title)}">
<meta property="og:description" content="${esc(c.ogDescription)}">
<meta property="og:url" content="${url(locale)}">
<meta property="og:locale" content="${ogLocale}">
<meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#060C1C">
<link rel="icon" href="/assets/brand/favicon-32.png" type="image/png">
<link rel="preload" href="/assets/fonts/${locale === 'ar' ? 'ko-sans-arabic-400' : 'loew-latin-400'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${BASE}/styles.css?v=${ASSET_VERSION}">
</head>
<body>
<a class="skip" id="skip" href="#main">${esc(c.skip)}</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="/${locale}" aria-label="M Creative"><img src="/assets/brand/logo-on-dark.svg" width="124" height="24" alt="M Creative"></a>
    <nav id="langnav" class="lang" aria-label="${esc(c.langNav)}">
      ${langs}
    </nav>
  </div>
</header>

<main id="main" class="wrap">
  <p class="backrow"><a id="back-link" href="/${locale}/articles/ai-agent-templates">${esc(c.article)}</a></p>
  <section class="intro">
    <h1 id="t-title"></h1>
    <p id="t-sub" class="lead"></p>
    <p id="t-privacy" class="note"></p>
    <noscript><p class="note">${esc(c.noscript)}</p></noscript>
  </section>

  <section class="rolebar" aria-labelledby="t-roleh">
    <h2 id="t-roleh"></h2>
    <div id="roles" class="chips" role="radiogroup"></div>
    <fieldset class="modes">
      <legend id="modes-legend" class="sr"></legend>
      <input type="radio" name="mode" id="mode-example" value="example" checked><label for="mode-example" id="mode-example-l"></label>
      <input type="radio" name="mode" id="mode-empty" value="empty"><label for="mode-empty" id="mode-empty-l"></label>
    </fieldset>
    <details id="roleinfo" class="info"></details>
  </section>

  <div id="tabs" class="tabs" role="tablist">
    <button type="button" role="tab" id="tab-fill" aria-controls="panel-fill" aria-selected="true"></button>
    <button type="button" role="tab" id="tab-preview" class="tab-preview" aria-controls="panel-preview" aria-selected="false" tabindex="-1"></button>
    <button type="button" role="tab" id="tab-tests" aria-controls="panel-tests" aria-selected="false" tabindex="-1"></button>
  </div>

  <div class="layout">
    <div class="col">
      <section id="panel-fill" class="panel" role="tabpanel" aria-labelledby="tab-fill"></section>
      <section id="panel-tests" class="panel" role="tabpanel" aria-labelledby="tab-tests" hidden>
        <h2 id="t-testsh"></h2>
        <p id="t-testsintro" class="hint"></p>
        <div id="tests-list"></div>
        <button type="button" id="copy-tests" class="btn ghost"></button>
      </section>
    </div>

    <aside id="panel-preview" class="preview" role="tabpanel" aria-labelledby="tab-preview">
      <div class="pv-head">
        <h2 id="t-previewh"></h2>
        <div class="progress">
          <span id="progress"></span>
          <div id="bar" class="bar" role="progressbar" aria-valuemin="0" aria-valuenow="0" aria-valuemax="1" aria-labelledby="progress"><i id="bar-fill"></i></div>
        </div>
      </div>
      <div id="preview-missing" class="missing" hidden></div>
      <div id="preview-body" class="doc" tabindex="0" hidden></div>
      <div class="pv-actions">
        <button type="button" id="copy-btn" class="btn" disabled></button>
        <button type="button" id="select-btn" class="btn ghost" disabled></button>
        <span id="chars" class="chars"></span>
      </div>
      <p id="status" class="status" role="status" aria-live="polite"></p>
      <p id="t-setup" class="setup"></p>
    </aside>
  </div>
</main>
<script src="${BASE}/data.js?v=${ASSET_VERSION}"></script>
<script src="${BASE}/app.js?v=${ASSET_VERSION}"></script>
</body>
</html>
`
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) return new Response('Not found', { status: 404 })
  return new Response(render(locale), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
    },
  })
}
