import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Services } from './collections/Services'
import { Offers } from './collections/Offers'
import { Markets } from './collections/Markets'
import { Projects } from './collections/Projects'
import { Articles } from './collections/Articles'
import { Inquiries } from './collections/Inquiries'
import { BoardComments, Boards } from './collections/Boards'
import { boardEndpoints } from './board/endpoints'
import { SiteSettings } from './globals/SiteSettings'
import { Homepage } from './globals/Homepage'
import { AboutPage } from './globals/AboutPage'
import { siteUrl } from './lib/site-url'
import { uploadEndpoint } from './mcp/media'
import { mcp } from './mcp/plugin'
import { keepRowIdsPlugin } from './mcp/row-ids'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const env = process.env as Record<string, string | undefined>

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      graphics: {
        Logo: '/components/admin/logo',
        Icon: '/components/admin/icon',
      },
    },
    meta: {
      title: 'M Creative — Admin',
      description: 'M Creative content admin',
      // Payload builds its default share image from localhost, so the admin uses the site's own image.
      defaultOGImageType: 'off',
      openGraph: {
        siteName: 'M Creative',
        title: 'M Creative — Admin',
        description: 'M Creative content admin',
        images: [{ url: new URL('/assets/brand/og-image.jpg', siteUrl()).href, width: 1200, height: 630 }],
      },
      icons: [
        {
          rel: 'icon',
          type: 'image/svg+xml',
          url: '/assets/brand/mark.svg',
        },
      ],
    },
  },
  collections: [Users, Media, Services, Offers, Markets, Projects, Articles, Inquiries, Boards, BoardComments],
  globals: [SiteSettings, Homepage, AboutPage],
  endpoints: [uploadEndpoint, ...boardEndpoints],
  plugins: [keepRowIdsPlugin, mcp],
  localization: {
    locales: [
      { label: 'العربية', code: 'ar', rtl: true },
      { label: 'English', code: 'en' },
      // Not every synced project has Turkish text: English reads better there than Arabic.
      { label: 'Türkçe', code: 'tr', fallbackLocale: 'en' },
    ],
    defaultLocale: 'ar',
    fallback: true,
  },
  editor: lexicalEditor(),
  secret: env.PAYLOAD_SECRET || '',
  // Without SMTP Payload writes emails to the log. The adapter would instead ask ethereal.email for a test
  // account at every start, and the whole site fails to start when that request fails.
  email: env.SMTP_HOST
    ? nodemailerAdapter({
        defaultFromAddress: env.EMAIL_FROM_ADDRESS || 'no-reply@mcreative.agency',
        defaultFromName: env.EMAIL_FROM_NAME || 'M Creative',
        transportOptions: {
          host: env.SMTP_HOST,
          port: Number(env.SMTP_PORT || 587),
          secure: env.SMTP_SECURE === 'true',
          ...(env.SMTP_USER && env.SMTP_PASS ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
        },
      })
    : undefined,
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: env.DATABASE_URI || '',
  }),
})
