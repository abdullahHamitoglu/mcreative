import path from 'path'
import type { CollectionConfig } from 'payload'

const FILE_FIELDS = ['filename', 'mimeType', 'filesize', 'width', 'height', 'url', 'thumbnailURL', 'sizes'] as const

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  hooks: {
    beforeChange: [
      // The MCP update tool also offers the file details as fields. Without a new file they stay as they
      // are, because a changed name would only break the link to the file on disk.
      ({ data, operation, originalDoc, req }) =>
        operation === 'update' && req.payloadAPI === 'MCP' && !req.file
          ? { ...data, ...Object.fromEntries(FILE_FIELDS.map((name) => [name, originalDoc?.[name]])) }
          : data,
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      localized: true,
    },
  ],
  upload: {
    staticDir: path.join(process.cwd(), 'media'),
    imageSizes: [
      { name: 'thumbnail', width: 400 },
      { name: 'card', width: 800 },
      { name: 'full', width: 2000, withoutEnlargement: true },
    ],
    adminThumbnail: ({ doc }): string | false => {
      const docUrl = typeof doc.url === 'string' ? doc.url : ''
      if (doc.mimeType === 'image/svg+xml') return docUrl || false
      if (doc.sizes && typeof doc.sizes === 'object' && 'thumbnail' in doc.sizes) {
        const sizes = doc.sizes as Record<string, { url?: string } | undefined>
        return sizes.thumbnail?.url || docUrl || false
      }
      return docUrl || false
    },
    modifyResponseHeaders({ headers }) {
      if (headers.get('content-type') === 'application/xml') {
        headers.set('content-type', 'image/svg+xml; charset=utf-8')
      }
      return headers
    },
  },
}
