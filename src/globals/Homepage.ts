import type { Field, GlobalConfig } from 'payload'

const text = (name: string, label: string, description?: string): Field => ({
  name,
  type: 'text',
  label,
  localized: true,
  admin: { description },
})

const area = (name: string, label: string): Field => ({ name, type: 'textarea', label, localized: true })

const image = (label: string): Field => ({
  name: 'image',
  type: 'upload',
  relationTo: 'media',
  label,
  admin: { description: 'اختياري — اتركه فارغاً لاستخدام صورة التصميم المعتمدة' },
})

const heading: Field[] = [
  text('eyebrow', 'السطر الصغير فوق العنوان'),
  text('title', 'العنوان'),
  text('highlight', 'الكلمة المميّزة', 'انسخ الجزء المميّز من العنوان حرفياً (مع الكشيدة إن وُجدت) ليظهر ملوّناً'),
]

/**
 * Group names (`heroSection`, …) differ from the previous design's `hero`/`statement` on purpose:
 * the old copy already stored in existing databases must not leak into the new page.
 */
export const Homepage: GlobalConfig = {
  slug: 'homepage',
  label: 'Home Page',
  admin: {
    description:
      'نصوص الصفحة الرئيسية حسب التصميم المعتمد (design.md). أي حقل يُترك فارغاً يظهر مكانه النص الافتراضي. المشاريع تُدار من Projects.',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'الهيرو',
          fields: [
            {
              name: 'heroSection',
              type: 'group',
              label: false,
              fields: [
                ...heading,
                area('subtitle', 'السطر الفرعي'),
                text('primaryCta', 'الزر الأساسي'),
                text('secondaryCta', 'الزر الثانوي'),
                image('صورة الهيرو'),
              ],
            },
          ],
        },
        {
          label: 'شريك النجاح',
          fields: [
            {
              name: 'partnerSection',
              type: 'group',
              label: false,
              fields: [
                ...heading,
                area('subtitle', 'السطر الفرعي'),
                {
                  name: 'cards',
                  type: 'array',
                  label: 'البطاقات',
                  maxRows: 6,
                  fields: [
                    {
                      name: 'icon',
                      type: 'select',
                      label: 'الأيقونة',
                      defaultValue: 'layers',
                      options: [
                        { label: 'طبقات', value: 'layers' },
                        { label: 'برق', value: 'bolt' },
                        { label: 'أشخاص', value: 'people' },
                      ],
                    },
                    text('title', 'العنوان'),
                    area('text', 'النص'),
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'الذكاء الاصطناعي',
          fields: [
            {
              name: 'aiSection',
              type: 'group',
              label: false,
              fields: [
                ...heading,
                text('subtitle', 'السطر الفرعي'),
                area('lede', 'الفقرة'),
                { name: 'points', type: 'array', label: 'النقاط', maxRows: 6, fields: [area('text', 'النص')] },
                text('cta', 'نص الزر'),
                image('صورة القسم'),
              ],
            },
          ],
        },
        {
          label: 'Vibe Coding',
          fields: [
            {
              name: 'vibeSection',
              type: 'group',
              label: false,
              fields: [
                ...heading,
                area('subtitle', 'السطر الفرعي'),
                text('priceLead', 'الكلمة قبل السعر'),
                {
                  name: 'price',
                  type: 'text',
                  label: 'السعر',
                  admin: { description: 'نفس القيمة بكل اللغات، مثال: $500. يظهر أيضاً في خيارات نموذج التواصل' },
                },
                {
                  name: 'pills',
                  type: 'array',
                  label: 'المزايا',
                  maxRows: 6,
                  fields: [{ name: 'label', type: 'text', label: 'النص', required: true }],
                },
                text('freeWord', 'كلمة «مجاناً»'),
                area('note', 'ملاحظة'),
                text('cta', 'نص الزر'),
                image('صورة القسم'),
              ],
            },
          ],
        },
        {
          label: 'أعمالنا',
          fields: [
            {
              name: 'workSection',
              type: 'group',
              label: false,
              admin: { description: 'يظهر هنا حتى 6 مشاريع مفعّل فيها خيار featured' },
              fields: [
                text('eyebrow', 'السطر الصغير فوق العنوان'),
                text('title', 'العنوان'),
                text('subtitle', 'السطر الفرعي'),
                text('cta', 'نص الزر'),
              ],
            },
          ],
        },
        {
          label: 'كيف نعمل',
          fields: [
            {
              name: 'howSection',
              type: 'group',
              label: false,
              fields: [
                ...heading,
                {
                  name: 'steps',
                  type: 'array',
                  label: 'الخطوات',
                  maxRows: 8,
                  fields: [text('title', 'العنوان'), area('text', 'النص')],
                },
              ],
            },
          ],
        },
        {
          label: 'التواصل',
          fields: [
            { name: 'contactSection', type: 'group', label: false, fields: [...heading, area('subtitle', 'السطر الفرعي')] },
          ],
        },
        {
          label: 'SEO',
          fields: [
            {
              name: 'seo',
              type: 'group',
              label: false,
              fields: [text('title', 'عنوان الصفحة في البحث'), area('description', 'وصف الصفحة في البحث')],
            },
          ],
        },
      ],
    },
  ],
}
