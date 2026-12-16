'use server'

import { headers } from 'next/headers'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { inquiryEmail } from '@/emails/inquiry'
import { isLocale } from '@/i18n/locales'
import { isEmail, parseInquiry, type InquiryField } from '@/lib/inquiry'
import { createRateLimiter } from '@/lib/rate-limit'

export type InquiryResult = { status: 'ok' | 'limited' | 'error' } | { status: 'invalid'; fields: InquiryField[] }

const allow = createRateLimiter({ max: 5, windowMs: 10 * 60 * 1000 })

/** Best effort: the request is already stored, so a mail problem must not look like a failed request. */
async function notify(payload: Payload, inquiry: Parameters<typeof inquiryEmail>[0]): Promise<void> {
  if (!process.env.SMTP_HOST) return
  try {
    const { contact } = await payload.findGlobal({ slug: 'site-settings' })
    if (!contact?.email) return
    await payload.sendEmail({
      to: contact.email,
      // The sender is a no-reply address, so "Reply" must go to the visitor.
      ...(isEmail(inquiry.contact) ? { replyTo: { name: inquiry.name, address: inquiry.contact } } : {}),
      ...inquiryEmail(inquiry),
    })
  } catch (err) {
    payload.logger.error({ err, msg: 'Contact form: the notification email failed' })
  }
}

export async function submitInquiry(locale: string, data: FormData): Promise<InquiryResult> {
  if (!(data instanceof FormData)) return { status: 'error' }
  if (data.get('website')) return { status: 'ok' }

  const { value, invalid } = parseInquiry(data)
  if (invalid.length) return { status: 'invalid', fields: invalid }

  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  if (!allow(ip)) return { status: 'limited' }

  const payload = await getPayload({ config })
  const visitorLocale = isLocale(locale) ? locale : undefined
  let id: string
  try {
    ;({ id } = await payload.create({ collection: 'inquiries', data: { ...value, visitorLocale, status: 'new' } }))
  } catch (err) {
    payload.logger.error({ err, msg: 'Contact form: the request was not saved' })
    return { status: 'error' }
  }
  await notify(payload, { ...value, id, visitorLocale })
  return { status: 'ok' }
}
