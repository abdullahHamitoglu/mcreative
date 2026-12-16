import { LOCALE_LABELS, isLocale } from '../i18n/locales'
import { TOPIC_LABELS, isEmail, type InquiryInput } from '../lib/inquiry'
import { siteUrl } from '../lib/site-url'
import { FONT, escapeHtml, renderEmail } from './layout'

export interface Email {
  subject: string
  html: string
  text: string
}

const oneLine = (value: string): string => value.replace(/\s+/g, ' ').trim()

/** WhatsApp needs the country code. A local number (0555…) can only be called. */
export function contactAction(contact: string): { label: string; href: string } {
  if (isEmail(contact)) return { label: 'رد بالبريد', href: `mailto:${encodeURIComponent(contact).replace('%40', '@')}` }
  const digits = contact.replace(/\D/g, '').replace(/^00/, '')
  if (digits.startsWith('0') || digits.length < 10) return { label: 'اتصل بالعميل', href: `tel:${digits}` }
  return { label: 'رد عبر واتساب', href: `https://wa.me/${digits}` }
}

/** Not dir="auto": a phone number has no letters, and Gmail would move its "+" to the end. */
const row = (label: string, value: string): string => `
<tr><td style="padding:0 0 16px;border-bottom:1px solid #EBECED;">
  <p style="margin:16px 0 4px;${FONT}font-size:14px;line-height:1.4;font-weight:500;color:#666666;">${label}</p>
  <p dir="${/[֐-ࣿ]/.test(value) ? 'rtl' : 'ltr'}" style="margin:0;${FONT}font-size:17px;line-height:1.6;font-weight:700;color:#333333;text-align:right;word-break:break-word;">${escapeHtml(value)}</p>
</td></tr>`

const briefBox = (brief: string): string => `
<p style="margin:24px 0 8px;${FONT}font-size:14px;line-height:1.4;font-weight:500;color:#666666;">نبذة عن المشروع</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td dir="auto" bgcolor="#F3F8FF" style="padding:16px 24px;background-color:#F3F8FF;border-radius:14px;${FONT}font-size:17px;line-height:1.9;color:#333333;word-break:break-word;">${escapeHtml(brief).replace(/\r?\n/g, '<br>')}</td></tr></table>`

/** To the team: a visitor sent the contact form. */
export function inquiryEmail(inquiry: InquiryInput & { id: string; visitorLocale?: string | null }): Email {
  const name = oneLine(inquiry.name)
  const topic = TOPIC_LABELS[inquiry.topic]
  const request = inquiry.topic === 'help' ? 'طلب مساعدة' : 'طلب شراكة'
  const language = inquiry.visitorLocale && isLocale(inquiry.visitorLocale) ? LOCALE_LABELS[inquiry.visitorLocale] : undefined
  const adminUrl = new URL(`/admin/collections/inquiries/${encodeURIComponent(inquiry.id)}`, siteUrl()).href
  const fields: [string, string][] = [
    ['الاسم', name],
    ['وسيلة التواصل', inquiry.contact],
    ['الموضوع', topic],
    ...(language ? [['لغة الزائر', language] as [string, string]] : []),
    ...(inquiry.source ? [['المصدر', inquiry.source] as [string, string]] : []),
  ]
  return {
    subject: `طلب جديد من ${name} — ${topic}`,
    html: renderEmail({
      preview: `${name} · ${topic}`,
      eyebrow: 'نموذج التواصل',
      title: `وصلك ${request} جديد`,
      highlight: request,
      body: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:-16px;">${fields.map(([label, value]) => row(label, value)).join('')}</table>${inquiry.brief ? briefBox(inquiry.brief) : ''}`,
      action: contactAction(inquiry.contact),
      secondary: { label: 'افتح الطلب في لوحة التحكم', href: adminUrl },
      note: 'وصلتك هذه الرسالة لأن بريدك مسجّل لاستلام طلبات نموذج التواصل.',
    }),
    text: [...fields.map(([label, value]) => `${label}: ${value}`), ...(inquiry.brief ? ['', inquiry.brief] : []), '', adminUrl].join('\n'),
  }
}
