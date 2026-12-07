import type { GlobalConfig } from 'payload'

const NAV_HREF = /^(#[\w-]+|\/(?!\/)[\w\-/#]*)$/

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Settings',
  admin: {
    description: 'اسم الشركة، القائمة، بيانات التواصل، والفوتر',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'siteName',
      type: 'text',
      required: true,
      defaultValue: 'M Creative',
    },
    {
      // Not the previous `nav` field: existing databases still hold the old design's menu there.
      name: 'headerNav',
      type: 'array',
      label: 'روابط القائمة',
      labels: { singular: 'رابط', plural: 'روابط' },
      admin: { description: 'اتركها فارغة لاستخدام القائمة المعتمدة في التصميم' },
      fields: [
        { name: 'label', type: 'text', required: true, localized: true },
        {
          name: 'href',
          type: 'text',
          required: true,
          admin: {
            description:
              'قسم في الرئيسية (#partner، #ai، #vibe، #work، #how) أو صفحة (/projects، /about) بدون بادئة اللغة',
          },
          validate: (value: unknown) =>
            (typeof value === 'string' && NAV_HREF.test(value)) || 'اكتب رابطاً يبدأ بـ # أو / مثل #work أو /projects',
        },
      ],
    },
    {
      name: 'contact',
      type: 'group',
      label: 'التواصل',
      fields: [
        {
          name: 'email',
          type: 'email',
          admin: { description: 'يصله إشعار بكل طلب جديد من نموذج التواصل (يحتاج إعداد SMTP). لا يظهر في الموقع' },
        },
        {
          name: 'whatsapp',
          type: 'text',
          admin: { description: 'رقم واتساب مع رمز الدولة، بدون علامة + أو مسافات — مثال: 905xxxxxxxxx. يظهر في الفوتر عند تعبئته' },
        },
      ],
    },
    {
      name: 'socials',
      type: 'group',
      label: 'التواصل الاجتماعي',
      admin: { description: 'تظهر في الهيدر والفوتر عند تعبئتها فقط' },
      fields: [
        { name: 'instagram', type: 'text', admin: { placeholder: 'https://instagram.com/username' } },
        { name: 'linkedin', type: 'text', admin: { placeholder: 'https://linkedin.com/company/name' } },
      ],
    },
    {
      name: 'footerTagline',
      type: 'text',
      localized: true,
      label: 'شعار الفوتر',
    },
  ],
}
