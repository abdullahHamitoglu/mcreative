import type { CollectionConfig } from 'payload'
import { TOPICS, TOPIC_LABELS } from '../lib/inquiry'

/** Contact-form requests. Only the server action (Local API) creates them; the public API cannot. */
export const Inquiries: CollectionConfig = {
  slug: 'inquiries',
  labels: { singular: 'inquiry', plural: 'inquiries' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'contact', 'topic', 'status', 'createdAt'],
    description: 'طلبات نموذج التواصل',
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: () => false,
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  defaultSort: '-createdAt',
  fields: [
    { name: 'name', type: 'text', required: true, label: 'الاسم', admin: { readOnly: true } },
    { name: 'contact', type: 'text', required: true, label: 'وسيلة التواصل', admin: { readOnly: true } },
    {
      name: 'topic',
      type: 'select',
      required: true,
      label: 'الموضوع',
      admin: { readOnly: true },
      options: TOPICS.map((value) => ({ label: TOPIC_LABELS[value], value })),
    },
    { name: 'brief', type: 'textarea', label: 'نبذة عن المشروع', admin: { readOnly: true } },
    { name: 'source', type: 'text', label: 'المصدر', admin: { readOnly: true, position: 'sidebar', description: 'الصفحة التي أُرسل منها الطلب، مثال: article:logo-mistakes' } },
    { name: 'visitorLocale', type: 'text', label: 'لغة الزائر', admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      label: 'الحالة',
      admin: { position: 'sidebar' },
      options: [
        { label: 'جديد', value: 'new' },
        { label: 'تم التواصل', value: 'contacted' },
        { label: 'مغلق', value: 'closed' },
      ],
    },
  ],
}
