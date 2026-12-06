import type { Locale } from '../i18n/locales'

/**
 * The approved copy of the landing page (design.md), per locale. Used twice:
 *  - by `pnpm seed`, to fill the Homepage global in Payload;
 *  - as the fallback for any field left empty in Payload, so the page is never blank.
 *
 * Kashida ("ـ") in a `title`/`highlight` is purely visual: `Heading` gives screen readers the plain
 * word and shortens the stretch on mobile (design.md §3).
 */
export type CardIcon = 'layers' | 'bolt' | 'people'

export interface HomeContent {
  seo: { title: string; description: string }
  hero: {
    eyebrow: string
    title: string
    highlight: string
    subtitle: string
    primaryCta: string
    secondaryCta: string
    imageAlt: string
  }
  partner: {
    eyebrow: string
    title: string
    highlight: string
    subtitle: string
    cards: { icon: CardIcon; title: string; text: string }[]
  }
  ai: {
    eyebrow: string
    title: string
    highlight: string
    subtitle: string
    lede: string
    points: { text: string }[]
    cta: string
    imageAlt: string
  }
  vibe: {
    eyebrow: string
    title: string
    highlight: string
    subtitle: string
    priceLead: string
    price: string
    pills: { label: string }[]
    freeWord: string
    note: string
    cta: string
    imageAlt: string
  }
  work: { eyebrow: string; title: string; subtitle: string; cta: string }
  how: { eyebrow: string; title: string; highlight: string; steps: { title: string; text: string }[] }
  contact: { eyebrow: string; title: string; highlight: string; subtitle: string }
}

const PRICE = '$500'
const PILLS = [{ label: 'Server' }, { label: 'Domain' }, { label: 'Emails' }]

const ar: HomeContent = {
  seo: {
    title: 'M Creative — شركاء في النجاح',
    description:
      'M Creative شريكك التقني والإبداعي: نبني منتجاتك الرقمية، ونوظّف الذكاء الاصطناعي لخدمة شركتك، ونجهّز مشاريع Vibe Coding للإطلاق الفعلي.',
  },
  hero: {
    eyebrow: 'شركاء في النجاح',
    title: 'نحن نحتاجك أن تنجــــح',
    highlight: 'تنجــــح',
    subtitle: 'نصمّم ونبني منتجاتك الرقمية كشريك نجاح، لا كمزوّد خدمة عابر.',
    primaryCta: 'ابدأ شراكتك معنا',
    secondaryCta: 'اكتشف كيف نعمل',
    imageAlt: 'يد تحمل لوحاً زجاجياً متوهّجاً بأزرق عليه رمز M Creative',
  },
  partner: {
    eyebrow: 'شريك النجاح',
    title: 'لسنا مزوّد خدمة، بل شريك نجاح',
    highlight: 'شريك نجاح',
    subtitle: 'لا ننتظر قائمة مهام جاهزة؛ نفكّر معك في الأثر، ونبني حلولاً تدوم وتنمو مع مشروعك.',
    cards: [
      { icon: 'layers', title: 'رؤية تقنية متكاملة', text: 'نربط التصميم بالهندسة منذ اليوم الأول، فنتجنّب إعادة البناء وتضارب القرارات.' },
      { icon: 'bolt', title: 'سرعة إطلاق مدروسة', text: 'نسلّم نسخاً قابلة للاختبار والإطلاق بسرعة، دون التضحية بجودة الكود أو التجربة.' },
      { icon: 'people', title: 'التزام بعد الإطلاق', text: 'نبقى معك في التشغيل والتحسين، ونطوّر الميزات بناءً على سلوك مستخدميك الفعلي.' },
    ],
  },
  ai: {
    eyebrow: 'الذكاء الاصطناعي',
    title: 'الذكـــاء الاصطناعي',
    highlight: 'الذكـــاء',
    subtitle: 'استغلّه لأجل شركتك',
    lede: 'نخصّص لك وكلاء ذكاء اصطناعي يساعدونك على العمل بأقل التكاليف.',
    points: [
      { text: 'نؤتمت المهام المتكررة ونربطها بأنظمة عملك الحالية.' },
      { text: 'مساعدون أذكياء مخصّصون لبياناتك وطريقة عملك.' },
      { text: 'واجهات بسيطة تجعل الذكاء الاصطناعي أداة عملية لا تعقيداً إضافياً.' },
    ],
    cta: 'اجعل الذكاء الاصطناعي يعمل لأجلك',
    imageAlt: 'شريحة ذكاء اصطناعي زجاجية بدوائر زرقاء ونقطة ضوء ليمونية',
  },
  vibe: {
    eyebrow: 'Vibe Coding',
    title: 'حوّل مشروعك Vibe Coding إلى منتج جاهز للعمل',
    highlight: 'Vibe Coding',
    subtitle: 'سلّمنا مشروعك ونعيده إليك منتجاً أكثر أماناً، جاهزاً للعمل الفعلي.',
    priceLead: 'فقط بـ',
    price: PRICE,
    pills: PILLS,
    freeWord: 'مجانـــاً',
    note: 'تشمل الباقة الاستضافة والنطاق والبريد الرسمي دون رسوم إضافية.',
    cta: 'سلّمنا مشروعك',
    imageAlt: 'سيرفر وشاشة لإطلاق مشروع Vibe Coding',
  },
  work: { eyebrow: 'مشاريعنا', title: 'أعمال نفّذناها', subtitle: 'نماذج من مشاريع M Creative.', cta: 'كل الأعمال' },
  how: {
    eyebrow: 'كيف نعمل معك',
    title: 'أربع خطوات واضحة من الفكرة إلى الإطلاق',
    highlight: 'الفكرة إلى الإطلاق',
    steps: [
      { title: 'فهم الرؤية والهدف', text: 'جلسة مركّزة نحدد فيها الفكرة والجمهور وأسرع مسار لقيمة حقيقية.' },
      { title: 'تصميم التجربة والهوية', text: 'نحوّل المفهوم إلى واجهات واضحة وتجربة متماسكة قبل كتابة أي سطر كود.' },
      { title: 'البناء والتكامل الذكي', text: 'تطوير متين وسريع، مع دمج أدوات الذكاء الاصطناعي والبنية السحابية المناسبة.' },
      { title: 'الإطلاق والنمو المستمر', text: 'نطلق المشروع معك، ونتابع الأداء والتحسينات ليستمر نجاحه.' },
    ],
  },
  contact: {
    eyebrow: 'ابدأ الآن',
    title: 'لنبنِ نجاحك القادم',
    highlight: 'نجاحك',
    subtitle: 'شاركنا فكرتك أو مشروعك، وسنعود إليك بخطة عملية واضحة.',
  },
}

const en: HomeContent = {
  seo: {
    title: 'M Creative — Partners in success',
    description:
      'M Creative is your technical and creative partner: we build your digital products, put AI to work for your company, and get Vibe Coding projects ready for a real launch.',
  },
  hero: {
    eyebrow: 'Partners in success',
    title: 'We need you to succeed',
    highlight: 'succeed',
    subtitle: 'We design and build your digital products as a partner in your success, not a passing service provider.',
    primaryCta: 'Start your partnership',
    secondaryCta: 'See how we work',
    imageAlt: 'A hand holding a glowing blue glass panel with the M Creative mark',
  },
  partner: {
    eyebrow: 'Success partner',
    title: 'Not a service provider, but a success partner',
    highlight: 'success partner',
    subtitle:
      "We don't wait for a ready-made task list; we think about impact with you and build solutions that last and grow with your project.",
    cards: [
      { icon: 'layers', title: 'One technical vision', text: 'We connect design and engineering from day one, so we avoid rebuilds and conflicting decisions.' },
      { icon: 'bolt', title: 'Fast, considered launches', text: 'We quickly deliver versions you can test and launch, without giving up code quality or experience.' },
      { icon: 'people', title: 'Committed after launch', text: 'We stay with you to run and improve the product, and build features around how your users really behave.' },
    ],
  },
  ai: {
    eyebrow: 'Artificial intelligence',
    title: 'Artificial intelligence',
    highlight: 'intelligence',
    subtitle: 'Put it to work for your company',
    lede: 'We tailor AI agents for you that help you work at the lowest cost.',
    points: [
      { text: 'We automate repetitive tasks and connect them to your current systems.' },
      { text: 'Smart assistants tailored to your data and the way you work.' },
      { text: 'Simple interfaces that make AI a practical tool, not extra complexity.' },
    ],
    cta: 'Make AI work for you',
    imageAlt: 'A glass AI chip with blue circuits and a lime point of light',
  },
  vibe: {
    eyebrow: 'Vibe Coding',
    title: 'Turn your Vibe Coding project into a product ready for work',
    highlight: 'Vibe Coding',
    subtitle: 'Hand us your project and we return it as a safer product, ready for real use.',
    priceLead: 'Only',
    price: PRICE,
    pills: PILLS,
    freeWord: 'Free',
    note: 'The package includes hosting, a domain, and official email with no extra fees.',
    cta: 'Hand us your project',
    imageAlt: 'A server and a screen for launching a Vibe Coding project',
  },
  work: { eyebrow: 'Our projects', title: 'Work we have delivered', subtitle: 'Examples of M Creative projects.', cta: 'All work' },
  how: {
    eyebrow: 'How we work with you',
    title: 'Four clear steps from idea to launch',
    highlight: 'idea to launch',
    steps: [
      { title: 'Understand the vision and goal', text: 'A focused session to define the idea, the audience, and the fastest path to real value.' },
      { title: 'Design the experience and identity', text: 'We turn the concept into clear interfaces and a coherent experience before writing a line of code.' },
      { title: 'Build and integrate AI', text: 'Solid, fast development, with the right AI tools and cloud infrastructure built in.' },
      { title: 'Launch and keep growing', text: 'We launch the project with you, then follow performance and improvements so it keeps succeeding.' },
    ],
  },
  contact: {
    eyebrow: 'Start now',
    title: "Let's build your next success",
    highlight: 'success',
    subtitle: 'Share your idea or project and we will come back to you with a clear, practical plan.',
  },
}

const tr: HomeContent = {
  seo: {
    title: 'M Creative — Başarıda ortağınız',
    description:
      'M Creative teknik ve yaratıcı ortağınız: dijital ürünlerinizi geliştiriyor, yapay zekâyı şirketiniz için çalıştırıyor ve Vibe Coding projelerini gerçek lansmana hazırlıyoruz.',
  },
  hero: {
    eyebrow: 'Başarıda ortağınız',
    title: 'Başarmanıza ihtiyacımız var',
    highlight: 'Başarmanıza',
    subtitle: 'Dijital ürünlerinizi gelip geçici bir hizmet sağlayıcı olarak değil, başarı ortağınız olarak tasarlıyor ve geliştiriyoruz.',
    primaryCta: 'Ortaklığı başlatın',
    secondaryCta: 'Nasıl çalıştığımızı görün',
    imageAlt: 'Üzerinde M Creative simgesi olan mavi ışıklı cam paneli tutan bir el',
  },
  partner: {
    eyebrow: 'Başarı ortağı',
    title: 'Hizmet sağlayıcı değil, başarı ortağı',
    highlight: 'başarı ortağı',
    subtitle: 'Hazır bir görev listesi beklemiyoruz; etkiyi sizinle birlikte düşünüyor, projenizle büyüyen kalıcı çözümler geliştiriyoruz.',
    cards: [
      { icon: 'layers', title: 'Bütünleşik teknik vizyon', text: 'Tasarımı ilk günden mühendislikle birleştiriyor, yeniden geliştirmeyi ve çelişen kararları önlüyoruz.' },
      { icon: 'bolt', title: 'Hızlı ve planlı lansman', text: 'Kod kalitesinden veya deneyimden ödün vermeden test edilebilir ve yayınlanabilir sürümleri hızla teslim ediyoruz.' },
      { icon: 'people', title: 'Lansman sonrası bağlılık', text: 'İşletme ve iyileştirmede yanınızda kalıyor, özellikleri kullanıcılarınızın gerçek davranışına göre geliştiriyoruz.' },
    ],
  },
  ai: {
    eyebrow: 'Yapay zekâ',
    title: 'Yapay zekâ',
    highlight: 'zekâ',
    subtitle: 'Şirketiniz için kullanın',
    lede: 'En düşük maliyetle çalışmanıza yardımcı olan, size özel yapay zekâ ajanları hazırlıyoruz.',
    points: [
      { text: 'Tekrarlayan görevleri otomatikleştiriyor ve mevcut sistemlerinize bağlıyoruz.' },
      { text: 'Verilerinize ve çalışma biçiminize özel akıllı asistanlar.' },
      { text: 'Yapay zekâyı ek bir karmaşaya değil, pratik bir araca dönüştüren sade arayüzler.' },
    ],
    cta: 'Yapay zekâ sizin için çalışsın',
    imageAlt: 'Mavi devreli ve limon yeşili ışık noktalı cam yapay zekâ çipi',
  },
  vibe: {
    eyebrow: 'Vibe Coding',
    title: 'Vibe Coding projenizi kullanıma hazır bir ürüne dönüştürün',
    highlight: 'Vibe Coding',
    subtitle: 'Projenizi bize teslim edin; daha güvenli ve gerçek kullanıma hazır bir ürün olarak geri alın.',
    priceLead: 'Sadece',
    price: PRICE,
    pills: PILLS,
    freeWord: 'Ücretsiz',
    note: 'Paket; barındırma, alan adı ve kurumsal e-postayı ek ücret olmadan içerir.',
    cta: 'Projenizi teslim edin',
    imageAlt: 'Vibe Coding projesini yayına almak için sunucu ve ekran',
  },
  work: { eyebrow: 'Projelerimiz', title: 'Hayata geçirdiğimiz işler', subtitle: 'M Creative projelerinden örnekler.', cta: 'Tüm işler' },
  how: {
    eyebrow: 'Nasıl çalışıyoruz',
    title: 'Fikirden lansmana dört net adım',
    highlight: 'Fikirden lansmana',
    steps: [
      { title: 'Vizyonu ve hedefi anlamak', text: 'Fikri, hedef kitleyi ve gerçek değere giden en hızlı yolu belirlediğimiz odaklı bir görüşme.' },
      { title: 'Deneyimi ve kimliği tasarlamak', text: 'Tek satır kod yazmadan önce konsepti net arayüzlere ve tutarlı bir deneyime dönüştürüyoruz.' },
      { title: 'Geliştirme ve akıllı entegrasyon', text: 'Uygun yapay zekâ araçları ve bulut altyapısıyla sağlam ve hızlı geliştirme.' },
      { title: 'Lansman ve sürekli büyüme', text: 'Projeyi sizinle yayına alıyor, başarısı sürsün diye performansı ve iyileştirmeleri takip ediyoruz.' },
    ],
  },
  contact: {
    eyebrow: 'Şimdi başlayın',
    title: 'Bir sonraki başarınızı birlikte kuralım',
    highlight: 'başarınızı',
    subtitle: 'Fikrinizi veya projenizi paylaşın; size net ve uygulanabilir bir planla dönelim.',
  },
}

export const HOME_CONTENT: Record<Locale, HomeContent> = { ar, en, tr }
