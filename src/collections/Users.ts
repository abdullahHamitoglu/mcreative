import type { CollectionConfig } from 'payload'
import { RESET_SUBJECT, resetPasswordHtml, resetPasswordUrl } from '../emails/reset-password'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: {
    forgotPassword: {
      generateEmailSubject: () => RESET_SUBJECT,
      generateEmailHTML: ({ req, token, user } = {}) => {
        const devOrigin = process.env.NODE_ENV === 'development' && req?.url ? new URL(req.url).origin : undefined
        return resetPasswordHtml({ name: user?.name, url: resetPasswordUrl(token ?? '', devOrigin) })
      },
    },
  },
  fields: [
    {
      name: 'name',
      type: 'text',
    },
  ],
}
