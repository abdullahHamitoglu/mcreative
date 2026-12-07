import type { Block, CollectionConfig, Field } from 'payload'
import { ARTICLE_CATEGORIES, SLUG_PATTERN } from '../lib/article-types'
import { publishedWhere, readingMinutes } from '../lib/articles'

const MARKDOWN_HELP = 'Markdown مختصر: ## عنوان، ### عنوان فرعي، **عريض**، *مائل*، قوائم، [رابط](https://…)، `كود`، > اقتباس. بدون HTML'

const CATEGORY_LABELS: Record<(typeof ARTICLE_CATEGORIES)[number], string> = {
  branding: 'هوية بصرية',
  'social-media': 'سوشيال ميديا',
  web: 'مواقع وتطبيقات',
  marketing: 'تسويق',
  ai: 'ذكاء اصطناعي',
}

const ACTIONS = [
  { label: 'نموذج التواصل (الافتراضي)', value: 'contact' },
  { label: 'واتساب (يرجع للنموذج إن لم يوجد رقم)', value: 'whatsapp' },
  { label: 'رابط', value: 'link' },
]

/** One call-to-action button. Shared by the "cta" block and the closing block of every article. */
const buttonFields = (name: string, label: string, optional: boolean, localized: boolean): Field => ({
  name,
  type: 'group',
  label,
  fields: [
    {
      name: 'action',
      type: 'select',
      defaultValue: 'contact',
      options: ACTIONS,
      label: 'الإجراء',
      admin: { description: optional ? 'يظهر الزر فقط إذا كتبت نصه (label)' : 'contact ينقل لنموذج التواصل أسفل المقال ويختار «مساعدة بعد مقال»' },
    },
    { name: 'label', type: 'text', localized, label: 'نص الزر', admin: { description: optional ? 'فارغ = لا يظهر الزر' : 'فارغ = النص الافتراضي' } },
    {
      name: 'url',
      type: 'text',
      label: 'الرابط (لـ link فقط)',
      admin: { description: 'مسار داخلي يبدأ بـ / مثل /services (تضاف له بادئة اللغة) أو رابط https://', condition: (_, sibling) => sibling?.action === 'link' },
    },
  ],
})

const ctaFields = (localized: boolean): Field[] => [
  { name: 'heading', type: 'text', localized, label: 'العنوان', admin: { description: 'فارغ = النص الافتراضي «نقدر نساعدك»' } },
  { name: 'text', type: 'textarea', localized, label: 'النص' },
  buttonFields('primary', 'الزر الأساسي', false, localized),
  buttonFields('secondary', 'الزر الثانوي (اختياري)', true, localized),
]

const ctaBlock: Block = {
  slug: 'cta',
  interfaceName: 'ArticleCtaBlock',
  labels: { singular: 'صندوق «نقدر نساعدك»', plural: 'صناديق «نقدر نساعدك»' },
  fields: ctaFields(false),
}

const blocks: Block[] = [
  {
    slug: 'text',
    interfaceName: 'ArticleTextBlock',
    labels: { singular: 'نص', plural: 'نصوص' },
    fields: [{ name: 'body', type: 'textarea', required: true, label: 'النص (Markdown)', admin: { description: MARKDOWN_HELP } }],
  },
  {
    slug: 'steps',
    interfaceName: 'ArticleStepsBlock',
    labels: { singular: 'خطوات مرقّمة', plural: 'خطوات مرقّمة' },
    fields: [
      { name: 'heading', type: 'text', label: 'عنوان القائمة (اختياري)', admin: { description: 'يظهر كعنوان h2 ويدخل جدول المحتويات' } },
      {
        name: 'items',
        type: 'array',
        required: true,
        minRows: 1,
        label: 'الخطوات',
        labels: { singular: 'خطوة', plural: 'خطوات' },
        fields: [
          { name: 'title', type: 'text', required: true, label: 'عنوان الخطوة' },
          { name: 'body', type: 'textarea', label: 'الشرح (Markdown)', admin: { description: MARKDOWN_HELP } },
          { name: 'image', type: 'upload', relationTo: 'media', label: 'صورة (اختياري)' },
        ],
      },
    ],
  },
  {
    slug: 'callout',
    interfaceName: 'ArticleCalloutBlock',
    labels: { singular: 'تنبيه', plural: 'تنبيهات' },
    fields: [
      {
        name: 'tone',
        type: 'select',
        required: true,
        defaultValue: 'tip',
        options: [
          { label: 'نصيحة (tip)', value: 'tip' },
          { label: 'تحذير (warning)', value: 'warning' },
          { label: 'ملاحظة (note)', value: 'note' },
        ],
      },
      { name: 'title', type: 'text', label: 'العنوان (اختياري)' },
      { name: 'body', type: 'textarea', required: true, label: 'النص (Markdown)', admin: { description: MARKDOWN_HELP } },
    ],
  },
  {
    slug: 'compare',
    interfaceName: 'ArticleCompareBlock',
    labels: { singular: 'الغلط والصح', plural: 'مقارنات' },
    fields: [
      { name: 'wrongTitle', type: 'text', label: 'عنوان «الغلط»', admin: { description: 'فارغ = «الغلط»' } },
      { name: 'wrong', type: 'textarea', required: true, label: 'الغلط (Markdown)', admin: { description: MARKDOWN_HELP } },
      { name: 'wrongImage', type: 'upload', relationTo: 'media', label: 'صورة الغلط (اختياري)' },
      { name: 'rightTitle', type: 'text', label: 'عنوان «الصح»', admin: { description: 'فارغ = «الصح»' } },
      { name: 'right', type: 'textarea', required: true, label: 'الصح (Markdown)', admin: { description: MARKDOWN_HELP } },
      { name: 'rightImage', type: 'upload', relationTo: 'media', label: 'صورة الصح (اختياري)' },
    ],
  },
  {
    slug: 'image',
    interfaceName: 'ArticleImageBlock',
    labels: { singular: 'صورة', plural: 'صور' },
    fields: [
      { name: 'image', type: 'upload', relationTo: 'media', required: true },
      { name: 'caption', type: 'text', label: 'التعليق (اختياري)' },
    ],
  },
  ctaBlock,
]

const SEO_DESCRIPTION_MAX = 160

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'article', plural: 'articles' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'status', 'publishedAt'],
    description: 'مقالات تعليمية ترافق منشورات السوشيال ميديا — كل مقال بالعربي والإنجليزي والتركي، ويظهر بكل لغة فقط إذا اكتملت',
    preview: (doc, { locale }) => `/${locale || 'ar'}/articles/${String((doc as { slug?: string }).slug ?? '')}?preview=1`,
  },
  defaultSort: '-publishedAt',
  access: {
    // A visitor (and the public REST/GraphQL API) sees published articles only; a signed-in user, MCP keys included, sees all.
    read: ({ req }) => (req.user ? true : publishedWhere()),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if (data.status === 'published' && !data.publishedAt && !originalDoc?.publishedAt) data.publishedAt = new Date().toISOString()
        // Reading time follows the content unless an editor typed a different number.
        if (Array.isArray(data.content)) {
          const typed = typeof data.readingTime === 'number' && data.readingTime !== originalDoc?.readingTime
          if (!typed) data.readingTime = readingMinutes(data.content)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true, label: 'العنوان' },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: 'الرابط (slug)',
      validate: (value: string | null | undefined) =>
        typeof value === 'string' && SLUG_PATTERN.test(value) ? true : 'أحرف لاتينية صغيرة وأرقام وشرطات فقط، مثال: logo-mistakes',
      admin: { description: 'نفس الرابط بكل اللغات. أحرف لاتينية صغيرة وشرطات فقط، مثال: logo-mistakes' },
    },
    {
      name: 'status',
      type: 'select',
      // Not "required": it always has the default, and a required field would force every MCP client to send it.
      defaultValue: 'draft',
      label: 'الحالة',
      options: [
        { label: 'مسودة', value: 'draft' },
        { label: 'منشور', value: 'published' },
      ],
      admin: { position: 'sidebar', description: 'المسودة لا تظهر للزوار. انشر فقط عندما تكتمل اللغات الثلاث' },
    },
    {
      name: 'publishedAt',
      type: 'date',
      label: 'تاريخ النشر',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'يُملأ عند أول نشر. تاريخ بالمستقبل = مقال مجدول لا يظهر قبل وقته',
      },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      label: 'التصنيف',
      options: ARTICLE_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      localized: true,
      label: 'الملخص',
      admin: { description: 'جملة أو جملتان. يظهر في البطاقة وأعلى المقال، وهو وصف SEO الافتراضي' },
    },
    { name: 'coverImage', type: 'upload', relationTo: 'media', required: true, label: 'صورة الغلاف', admin: { description: 'المقاس المعتمد 1600×1000 (نسبة 16:10) في البطاقة وصفحة المقال. ضع العنصر الرئيسي في المنتصف بدون نص داخل الصورة.' } },
    {
      name: 'readingTime',
      type: 'number',
      localized: true,
      min: 1,
      label: 'وقت القراءة (دقائق)',
      admin: { position: 'sidebar', description: 'يُحسب تلقائياً من المحتوى. اكتب رقماً فقط لتغييره يدوياً' },
    },
    {
      name: 'content',
      type: 'blocks',
      required: true,
      minRows: 1,
      localized: true,
      label: 'المحتوى',
      blocks,
      admin: { description: 'بلوكات المقال بالترتيب. المحتوى يُكتب لكل لغة على حدة' },
    },
    {
      name: 'endCta',
      type: 'group',
      label: 'خاتمة «نقدر نساعدك»',
      admin: { description: 'تظهر بعد المحتوى. حتى لو تركتها فارغة تظهر بالنصوص الافتراضية' },
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: true, label: 'أظهر الخاتمة' },
        ...ctaFields(true),
      ],
    },
    { name: 'relatedService', type: 'relationship', relationTo: 'services', label: 'الخدمة المرتبطة (اختياري)' },
    { name: 'relatedOffer', type: 'relationship', relationTo: 'offers', label: 'العرض المرتبط (اختياري)' },
    {
      name: 'social',
      type: 'group',
      label: 'السوشيال ميديا',
      admin: { position: 'sidebar' },
      fields: [
        { name: 'campaignCode', type: 'text', index: true, label: 'رمز الحملة', admin: { description: 'يربط المقال بالمنشور، مثال: MC-2026-12-logo-mistakes' } },
        {
          name: 'posts',
          type: 'array',
          label: 'المنشورات المرتبطة',
          labels: { singular: 'منشور', plural: 'منشورات' },
          fields: [
            {
              name: 'platform',
              type: 'select',
              required: true,
              options: [
                { label: 'Instagram', value: 'instagram' },
                { label: 'LinkedIn', value: 'linkedin' },
                { label: 'Facebook', value: 'facebook' },
                { label: 'X', value: 'x' },
                { label: 'TikTok', value: 'tiktok' },
                { label: 'أخرى', value: 'other' },
              ],
            },
            { name: 'url', type: 'text', required: true },
          ],
        },
      ],
    },
    {
      name: 'seo',
      type: 'group',
      label: 'SEO',
      fields: [
        { name: 'metaTitle', type: 'text', localized: true, label: 'عنوان SEO', admin: { description: 'فارغ = عنوان المقال' } },
        {
          name: 'metaDescription',
          type: 'textarea',
          localized: true,
          label: 'وصف SEO',
          admin: { description: `فارغ = الملخص. الأفضل أقل من ${SEO_DESCRIPTION_MAX} حرفاً، وإلا يقصّه محرك البحث` },
        },
        { name: 'ogImage', type: 'upload', relationTo: 'media', label: 'صورة المشاركة (1200×630)', admin: { description: 'فارغ = صورة الغلاف' } },
      ],
    },
  ],
}
