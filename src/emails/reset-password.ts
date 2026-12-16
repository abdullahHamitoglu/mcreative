import { siteUrl } from '../lib/site-url'
import { escapeHtml, paragraph, renderEmail } from './layout'

export const RESET_SUBJECT = 'إعادة تعيين كلمة المرور'

/** The address comes from the settings, not from the request: a forged Host header must not receive the token. */
export function resetPasswordUrl(token: string, devOrigin?: string): string {
  return new URL(`/admin/reset/${encodeURIComponent(token)}`, devOrigin ?? siteUrl()).href
}

/** To an admin user who asked for a new password on /admin/forgot. */
export function resetPasswordHtml({ name, url }: { name?: string | null; url: string }): string {
  return renderEmail({
    preview: 'اختر كلمة مرور جديدة للوحة التحكم. الرابط صالح لمدة ساعة.',
    eyebrow: 'لوحة التحكم',
    title: 'إعادة تعيين كلمة المرور',
    highlight: 'كلمة المرور',
    body:
      paragraph(name ? `مرحباً ${escapeHtml(name)}،` : 'مرحباً،') +
      paragraph('وصلنا طلب لإعادة تعيين كلمة المرور لحسابك في لوحة تحكم M Creative. اضغط الزر لاختيار كلمة مرور جديدة. الرابط صالح لمدة ساعة واحدة.'),
    action: { label: 'اختر كلمة مرور جديدة', href: url },
    note: 'إذا لم تطلب ذلك فتجاهل هذه الرسالة، وستبقى كلمة مرورك كما هي.',
  })
}
