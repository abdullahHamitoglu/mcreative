/**
 * Fills Payload with the approved copy in ar / en / tr. Safe on a database that already has content:
 * anything that is filled in is left alone, unless you pass --force.
 *   pnpm seed            only what is missing
 *   pnpm seed --force    overwrite with the approved copy
 */
import { getPayload } from 'payload'
import config from '../payload.config'
import { HOME_CONTENT } from '../content/home'
import { SITE_CONTENT } from '../content/site'
import { LOCALES, type Locale } from '../i18n/locales'

const FORCE = process.argv.includes('--force')

type PayloadInstance = Awaited<ReturnType<typeof getPayload>>

/**
 * Array rows are shared across locales (only their localized subfields vary), so every locale-scoped
 * write must reuse the same row ids — otherwise only the last locale written survives.
 */
const withIds = <T extends object>(prefix: string, rows: T[]) => rows.map((row, i) => ({ ...row, id: `${prefix}-${i + 1}` }))

// ─── About Page ─────────────────────────────────────────────────────────────

const PROCESS_IDS = ['process-before', 'process-during', 'process-after']
const FOUNDER_IDS = ['founder-abdulmumin', 'founder-abdullah']

const aboutByLocale: Record<
  Locale,
  {
    heroTitle: string
    heroSubtitle: string
    story: string
    processIntro: { title: string; description: string }
    process: { id: string; stepLabel: string; title: string; description: string }[]
    founders: { id: string; name: string; role: string }[]
  }
> = {
  ar: {
    heroTitle: 'من نحن',
    heroSubtitle: 'شريك إبداعي واستراتيجي للعلامات العربية الطموحة، مقره تركيا.',
    story:
      'M Creative وكالة إبداعية واستراتيجية مقرها تركيا، يقودها فريق مؤسس يجمع بين الخبرة الإبداعية والتنفيذية.\nنعمل بنطاق واضح، ومسؤولية محددة عن التنفيذ، وتسعير شفاف — لا وعود مبالغ فيها، بل نظام عمل يستحق الثقة.\nنبدأ من علاقات المؤسسين والعرب في تركيا كسوق أول، ونوسّع بثبات كلما أثبتت كل مرحلة نفسها قبل الانتقال للتالية.',
    processIntro: {
      title: 'الاحتراف شيء تراه، لا مجرد وعد',
      description: 'وضوح قبل التنفيذ، وقيادة واحدة أثناء العمل، وصدق بعد التسليم.',
    },
    process: [
      { id: PROCESS_IDS[0], stepLabel: 'قبل التنفيذ', title: 'موجز واضح', description: 'مشكلة، جمهور، هدف، اتجاه إبداعي، ومقياس نجاح متفق عليه قبل البدء.' },
      { id: PROCESS_IDS[1], stepLabel: 'أثناء العمل', title: 'قيادة ومراجعات محددة', description: 'قائد مشروع واحد، جدول اعتماد، ونسخ موثقة، مع موافقة صريحة قبل أي توسع بالنطاق.' },
      { id: PROCESS_IDS[2], stepLabel: 'بعد التسليم', title: 'مراجعة صادقة', description: 'مراجعة لما تحقق وما لم يتحقق، دون نسب كل نتيجة إلى التصميم وحده.' },
    ],
    // name is shared (non-localized) across locales — kept in Latin transliteration
    // consistently in every locale block so it doesn't flip depending on write order.
    founders: [
      { id: FOUNDER_IDS[0], name: 'Abdulmumin', role: 'الإبداع والهوية' },
      { id: FOUNDER_IDS[1], name: 'Abdullah', role: 'التشغيل والعلاقة التجارية' },
    ],
  },
  en: {
    heroTitle: 'About Us',
    heroSubtitle: 'A creative and strategic partner for ambitious Arab brands, based in Turkey.',
    story:
      "M Creative is a creative and strategic agency based in Turkey, led by a founding team that combines creative and operational expertise.\nWe work with a clear scope, defined accountability for execution, and transparent pricing — no overblown promises, just a system of work that earns trust.\nWe start with our founders' relationships and the Arab community in Turkey as a first market, and expand steadily as each stage proves itself before moving to the next.",
    processIntro: {
      title: 'Professionalism is something you see, not just a promise',
      description: 'Clarity before execution, single ownership during the work, and honesty after delivery.',
    },
    process: [
      { id: PROCESS_IDS[0], stepLabel: 'Before Execution', title: 'A Clear Brief', description: 'Problem, audience, goal, creative direction, and an agreed success metric before starting.' },
      { id: PROCESS_IDS[1], stepLabel: 'During the Work', title: 'Clear Leadership and Reviews', description: 'A single project lead, an approval schedule, documented versions, and explicit sign-off before any scope expansion.' },
      { id: PROCESS_IDS[2], stepLabel: 'After Delivery', title: 'An Honest Review', description: "Reviewing what was achieved and what wasn't, without attributing every result to design alone." },
    ],
    founders: [
      { id: FOUNDER_IDS[0], name: 'Abdulmumin', role: 'Creative & Identity' },
      { id: FOUNDER_IDS[1], name: 'Abdullah', role: 'Operations & Client Relations' },
    ],
  },
  tr: {
    heroTitle: 'Hakkımızda',
    heroSubtitle: 'Türkiye merkezli, hırslı Arap markaları için yaratıcı ve stratejik bir ortak.',
    story:
      'M Creative, yaratıcı ve operasyonel uzmanlığı bir araya getiren bir kurucu ekip tarafından yönetilen, Türkiye merkezli yaratıcı ve stratejik bir ajanstır.\nNet bir kapsamla, uygulama için belirlenmiş sorumlulukla ve şeffaf fiyatlandırmayla çalışıyoruz — abartılı vaatler değil, güven kazanan bir çalışma sistemi sunuyoruz.\nKurucularımızın ilişkileriyle ve Türkiye\'deki Arap topluluğuyla ilk pazar olarak başlıyor, her aşama bir öncekini kanıtladıkça istikrarla büyüyoruz.',
    processIntro: {
      title: 'Profesyonellik bir vaat değil, gördüğünüz bir şeydir',
      description: 'Uygulamadan önce netlik, çalışma sırasında tek sorumluluk ve teslimattan sonra dürüstlük.',
    },
    process: [
      { id: PROCESS_IDS[0], stepLabel: 'Uygulamadan Önce', title: 'Net Bir Brief', description: 'Başlamadan önce sorun, hedef kitle, amaç, yaratıcı yön ve üzerinde anlaşılan bir başarı ölçütü.' },
      { id: PROCESS_IDS[1], stepLabel: 'Çalışma Sırasında', title: 'Net Liderlik ve İncelemeler', description: 'Tek bir proje lideri, onay takvimi, belgelenmiş sürümler ve kapsam genişlemesinden önce açık onay.' },
      { id: PROCESS_IDS[2], stepLabel: 'Teslimattan Sonra', title: 'Dürüst Bir Değerlendirme', description: 'Nelerin başarıldığını ve nelerin başarılamadığını, her sonucu yalnızca tasarıma bağlamadan değerlendirmek.' },
    ],
    founders: [
      { id: FOUNDER_IDS[0], name: 'Abdulmumin', role: 'Yaratıcılık ve Kimlik' },
      { id: FOUNDER_IDS[1], name: 'Abdullah', role: 'Operasyon ve Müşteri İlişkileri' },
    ],
  },
}

// ─── Services / Offers / Markets ────────────────────────────────────────────

type ServiceIcon = 'strategy' | 'identity' | 'visual' | 'marketing'

const servicesByLocale: Record<Locale, { title: string; description: string; icon: ServiceIcon; order: number }[]> = {
  ar: [
    { title: 'الاستراتيجية', description: 'فهم المشكلة، وتحديد التموضع والرسائل والأولويات قبل أي تنفيذ.', icon: 'strategy', order: 1 },
    { title: 'الهوية والأنظمة', description: 'بناء أو تطوير هوية بصرية متكاملة وأدلة استخدام واضحة.', icon: 'identity', order: 2 },
    { title: 'الإنتاج البصري', description: 'تصميم وتصوير ومحتوى بصري يعكس الهوية بجودة احترافية.', icon: 'visual', order: 3 },
    { title: 'التسويق', description: 'تخطيط الحملات وإدارتها الرقمية بما يخدم أهداف العلامة.', icon: 'marketing', order: 4 },
  ],
  en: [
    { title: 'Strategy', description: 'Understanding the problem, and defining positioning, messaging, and priorities before any execution.', icon: 'strategy', order: 1 },
    { title: 'Identity & Systems', description: 'Building or developing a complete visual identity with clear usage guidelines.', icon: 'identity', order: 2 },
    { title: 'Visual Production', description: 'Design, photography, and visual content that reflect the identity with professional quality.', icon: 'visual', order: 3 },
    { title: 'Marketing', description: "Planning and managing digital campaigns that serve the brand's goals.", icon: 'marketing', order: 4 },
  ],
  tr: [
    { title: 'Strateji', description: 'Herhangi bir uygulamadan önce sorunu anlamak; konumlandırma, mesajlaşma ve öncelikleri belirlemek.', icon: 'strategy', order: 1 },
    { title: 'Kimlik ve Sistemler', description: 'Eksiksiz bir görsel kimlik oluşturmak veya geliştirmek ve net kullanım kılavuzları hazırlamak.', icon: 'identity', order: 2 },
    { title: 'Görsel Üretim', description: 'Kimliği profesyonel kalitede yansıtan tasarım, fotoğrafçılık ve görsel içerik.', icon: 'visual', order: 3 },
    { title: 'Pazarlama', description: 'Markanın hedeflerine hizmet eden dijital kampanyaların planlanması ve yönetimi.', icon: 'marketing', order: 4 },
  ],
}

const offersByLocale: Record<Locale, { index: string; title: string; whatBuys: string; scopeNote: string; order: number }[]> = {
  ar: [
    { index: '01', title: 'تشخيص واستراتيجية', whatBuys: 'فهم المشكلة والتموضع والرسائل والأولويات، في وثيقة قرار واضحة.', scopeNote: 'وثيقة قرار؛ لا يشمل التنفيذ تلقائياً', order: 1 },
    { index: '02', title: 'إطلاق أو تطوير علامة', whatBuys: 'هوية وأصول ومحتوى وإنتاج لحملة محددة، بمراحل واعتمادات واضحة.', scopeNote: 'مخرجات ومراحل واعتمادات مسعّرة', order: 2 },
    { index: '03', title: 'شراكة إبداعية مستمرة', whatBuys: 'تخطيط وإنتاج وتحسين دوري لعلامتك على امتداد الوقت.', scopeNote: 'قدرة عمل محددة؛ ليست طلبات مفتوحة', order: 3 },
  ],
  en: [
    { index: '01', title: 'Diagnosis & Strategy', whatBuys: 'Understanding the problem, positioning, messaging, and priorities, in a clear decision document.', scopeNote: 'A decision document; does not automatically include execution', order: 1 },
    { index: '02', title: 'Brand Launch or Development', whatBuys: 'Identity, assets, content, and production for a specific campaign, with clear phases and approvals.', scopeNote: 'Priced deliverables, phases, and approvals', order: 2 },
    { index: '03', title: 'Ongoing Creative Partnership', whatBuys: 'Ongoing planning, production, and refinement for your brand over time.', scopeNote: 'A defined work capacity; not open-ended requests', order: 3 },
  ],
  tr: [
    { index: '01', title: 'Teşhis ve Strateji', whatBuys: 'Sorunu, konumlandırmayı, mesajlaşmayı ve öncelikleri net bir karar belgesinde anlamak.', scopeNote: 'Bir karar belgesi; otomatik olarak uygulamayı içermez', order: 1 },
    { index: '02', title: 'Marka Lansmanı veya Geliştirme', whatBuys: 'Belirli bir kampanya için kimlik, materyaller, içerik ve üretim; net aşamalar ve onaylarla.', scopeNote: 'Fiyatlandırılmış çıktılar, aşamalar ve onaylar', order: 2 },
    { index: '03', title: 'Sürekli Yaratıcı Ortaklık', whatBuys: 'Zaman içinde markanız için sürekli planlama, üretim ve iyileştirme.', scopeNote: 'Tanımlanmış bir çalışma kapasitesi; açık uçlu talepler değil', order: 3 },
  ],
}

const marketsByLocale: Record<Locale, { stage: string; title: string; description: string; order: number }[]> = {
  ar: [
    { stage: 'البداية', title: 'العرب في تركيا', description: 'علاقات المؤسسين وعرض محدد لشريحة واحدة، قبل أي توسع.', order: 1 },
    { stage: 'التوسع المدروس', title: 'سوق عربي واحد', description: 'خدمات قابلة للتسليم عن بعد، بعد إثبات البيع والتوطين والتحصيل.', order: 2 },
    { stage: 'فرصة مشروطة', title: 'سوريا', description: 'عملاء وشركات محددون ضمن شروط دفع وتحقق واضحة.', order: 3 },
    { stage: 'مسار لاحق', title: 'العملاء الأتراك', description: 'عرض ومحتوى محليان تحت العلامة الحالية، عند نضوج الطلب المتكرر.', order: 4 },
  ],
  en: [
    { stage: 'The Start', title: 'Arabs in Turkey', description: "Founders' relationships and a defined offer for a single segment, before any expansion.", order: 1 },
    { stage: 'Deliberate Expansion', title: 'A Single Arab Market', description: 'Remotely deliverable services, after proving sales, localization, and collection.', order: 2 },
    { stage: 'A Conditional Opportunity', title: 'Syria', description: 'Specific clients and companies within clear payment and verification terms.', order: 3 },
    { stage: 'A Later Path', title: 'Turkish Clients', description: 'A local offer and content under the current brand, once recurring demand matures.', order: 4 },
  ],
  tr: [
    { stage: 'Başlangıç', title: 'Türkiye\'deki Araplar', description: 'Kurucuların ilişkileri ve herhangi bir genişlemeden önce tek bir segment için tanımlanmış bir teklif.', order: 1 },
    { stage: 'Bilinçli Genişleme', title: 'Tek Bir Arap Pazarı', description: 'Satış, yerelleştirme ve tahsilatın kanıtlanmasının ardından uzaktan sunulabilen hizmetler.', order: 2 },
    { stage: 'Koşullu Bir Fırsat', title: 'Suriye', description: 'Net ödeme ve doğrulama koşulları çerçevesinde belirli müşteriler ve şirketler.', order: 3 },
    { stage: 'Sonraki Bir Yol', title: 'Türk Müşteriler', description: 'Tekrarlayan talep olgunlaştığında, mevcut marka altında yerel bir teklif ve içerik.', order: 4 },
  ],
}

async function seedSiteSettings(payload: PayloadInstance) {
  const current = await payload.findGlobal({ slug: 'site-settings' })
  if (current.headerNav?.length && !FORCE) return 'kept'
  for (const locale of LOCALES) {
    const { nav, tagline } = SITE_CONTENT[locale]
    await payload.updateGlobal({ slug: 'site-settings', locale, data: { headerNav: withIds('nav', nav), footerTagline: tagline } })
  }
  return 'written'
}

async function seedHomepage(payload: PayloadInstance) {
  const current = await payload.findGlobal({ slug: 'homepage' })
  if (current.heroSection?.title && !FORCE) return 'kept'
  for (const locale of LOCALES) {
    const { seo, hero, partner, ai, vibe, work, how, contact } = HOME_CONTENT[locale]
    await payload.updateGlobal({
      slug: 'homepage',
      locale,
      data: {
        seo,
        heroSection: hero,
        partnerSection: { ...partner, cards: withIds('partner', partner.cards) },
        aiSection: { ...ai, points: withIds('ai', ai.points) },
        vibeSection: { ...vibe, pills: withIds('pill', vibe.pills) },
        workSection: work,
        howSection: { ...how, steps: withIds('step', how.steps) },
        contactSection: contact,
      },
    })
  }
  return 'written'
}

async function seedAbout(payload: PayloadInstance) {
  const current = await payload.findGlobal({ slug: 'about-page' })
  if (current.story && !FORCE) return 'kept'
  for (const locale of LOCALES) {
    await payload.updateGlobal({ slug: 'about-page', locale, data: aboutByLocale[locale] })
  }
  return 'written'
}

/** Rows are matched by `order`, the only value that is the same in every locale. */
async function seedList<T extends { order: number }>(
  payload: PayloadInstance,
  collection: 'services' | 'offers' | 'markets',
  byLocale: Record<Locale, T[]>,
) {
  const { totalDocs } = await payload.count({ collection })
  if (totalDocs && !FORCE) return 'kept'
  for (const [i, ar] of byLocale.ar.entries()) {
    const existing = await payload.find({ collection, where: { order: { equals: ar.order } }, limit: 1 })
    const doc = existing.docs[0] ?? (await payload.create({ collection, locale: 'ar', data: ar as never }))
    for (const locale of LOCALES) {
      await payload.update({ collection, id: doc.id, locale, data: byLocale[locale][i] as never })
    }
  }
  return 'written'
}

async function seed() {
  const payload = await getPayload({ config })
  const report = {
    'site-settings': await seedSiteSettings(payload),
    homepage: await seedHomepage(payload),
    'about-page': await seedAbout(payload),
    services: await seedList(payload, 'services', servicesByLocale),
    offers: await seedList(payload, 'offers', offersByLocale),
    markets: await seedList(payload, 'markets', marketsByLocale),
  }
  console.table(report)
  console.log('Projects are loaded separately: pnpm import:projects')
  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
