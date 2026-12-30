import type { Access, CollectionConfig } from 'payload'

// The private ideas boards at /board/<slug>. Pages and agents reach them only through src/board/endpoints.ts,
// which checks its own keys; here the data is only visible to people signed in to the dashboard.
const signedIn: Access = ({ req }) => req.user?.collection === 'users'

export const Boards: CollectionConfig = {
  slug: 'boards',
  labels: { singular: 'board', plural: 'boards' },
  graphQL: false,
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'updatedAt'],
    description: 'لوحات الأفكار الخاصة. تُحدَّث من سكربت المزامنة فقط',
  },
  access: { read: signedIn, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'الاسم' },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, label: 'الرابط' },
    { name: 'data', type: 'json', required: true, label: 'محتوى اللوحة' },
  ],
}

export const COMMENT_TYPES = ['comment', 'decision', 'executed'] as const
export const COMMENT_STATUSES = ['new', 'doing', 'done', 'rejected'] as const

export const BoardComments: CollectionConfig = {
  slug: 'board-comments',
  labels: { singular: 'board comment', plural: 'board comments' },
  graphQL: false,
  admin: {
    useAsTitle: 'text',
    defaultColumns: ['board', 'item', 'type', 'text', 'status', 'createdAt'],
    description: 'تعليقات وقرارات لوحات الأفكار',
  },
  access: { read: signedIn, create: () => false, update: () => false, delete: signedIn },
  defaultSort: '-createdAt',
  fields: [
    { name: 'board', type: 'text', required: true, index: true, label: 'اللوحة' },
    { name: 'item', type: 'number', required: true, label: 'رقم البند' },
    { name: 'itemStatus', type: 'text', label: 'حالة البند وقت الكتابة' },
    {
      name: 'type',
      type: 'select',
      required: true,
      label: 'النوع',
      options: [
        { label: 'تعليق', value: 'comment' },
        { label: 'قرار', value: 'decision' },
        { label: 'تم التنفيذ', value: 'executed' },
      ],
    },
    { name: 'text', type: 'textarea', label: 'النص' },
    { name: 'author', type: 'text', required: true, label: 'الكاتب' },
    {
      name: 'status',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'new',
      label: 'الحالة',
      options: [
        { label: 'جديد', value: 'new' },
        { label: 'عم ننفّذ', value: 'doing' },
        { label: 'تنفّذ', value: 'done' },
        { label: 'ما رح ننفّذه', value: 'rejected' },
      ],
    },
    { name: 'reply', type: 'textarea', label: 'الرد' },
    { name: 'undone', type: 'checkbox', defaultValue: false, label: 'تراجع عنه صاحبه' },
    // Board + the id the page gave this entry: sending the same entry again never saves it twice.
    { name: 'entryKey', type: 'text', required: true, unique: true, index: true, admin: { hidden: true } },
  ],
}
