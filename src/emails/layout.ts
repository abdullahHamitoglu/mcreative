import { SITE_CONTENT } from '../content/site'
import { siteUrl } from '../lib/site-url'

/**
 * The frame of every email, after design.md: dark head, white card, ink footer, one primary button.
 * Mail programs ignore style sheets, web fonts and SVG, so it uses tables, inline styles, solid colours
 * behind each gradient, and a PNG logo.
 */
export interface EmailContent {
  /** Short text that mail programs show next to the subject. */
  preview: string
  eyebrow: string
  title: string
  /** The part of the title in blue. */
  highlight: string
  /** Safe HTML: escape every value with `escapeHtml`. */
  body: string
  action: { label: string; href: string }
  secondary?: { label: string; href: string }
  note: string
}

export const FONT = `font-family:'KO Sans','Loew','IBM Plex Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif;`

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (char) => ESCAPES[char])

export const paragraph = (html: string): string =>
  `<p style="margin:0 0 16px;${FONT}font-size:17px;line-height:1.9;color:#333333;">${html}</p>`

const titleHtml = (title: string, highlight: string): string =>
  escapeHtml(title).replace(escapeHtml(highlight), (match) => `<span style="color:#518DE5;">${match}</span>`)

const head = ({ eyebrow, title, highlight }: EmailContent): string => `
<tr><td class="mc-dark mc-pad" bgcolor="#060C1C" style="padding:32px 40px 40px;background-color:#060C1C;background-image:linear-gradient(35deg,#000000 0%,#2B2B2B 100%);border-radius:24px 24px 0 0;">
  <a href="${siteUrl().href}" style="text-decoration:none;"><img src="${new URL('/assets/brand/email-logo.png', siteUrl()).href}" width="155" height="30" alt="M Creative" style="display:block;border:0;width:155px;height:30px;${FONT}font-size:20px;font-weight:700;color:#FFFFFF;"></a>
  <p style="margin:40px 0 8px;${FONT}font-size:14px;line-height:1.4;font-weight:500;color:#F3F8FF;"><span style="color:#C3D830;">&#9679;</span>&nbsp; ${escapeHtml(eyebrow)}</p>
  <h1 class="mc-title" style="margin:0;${FONT}font-size:34px;line-height:1.3;font-weight:700;color:#FFFFFF;">${titleHtml(title, highlight)}</h1>
</td></tr>`

const buttons = ({ action, secondary }: EmailContent): string => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="mc-btn" style="margin:32px 0 0;"><tr>
  <td align="center" bgcolor="#0D52BF" style="border-radius:999px;background-color:#0D52BF;background-image:linear-gradient(205deg,#518DE5 0%,#0D52BF 70%);">
    <a href="${escapeHtml(action.href)}" style="display:block;padding:15px 32px;${FONT}font-size:19px;line-height:26px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:999px;">${escapeHtml(action.label)}</a>
  </td>
</tr></table>${
  secondary
    ? `
<p style="margin:24px 0 0;${FONT}font-size:15px;line-height:1.6;"><a href="${escapeHtml(secondary.href)}" style="color:#0D52BF;font-weight:500;text-decoration:underline;">${escapeHtml(secondary.label)}</a></p>`
    : ''
}`

const footer = (note: string): string => `
<tr><td class="mc-pad" bgcolor="#060C1C" style="padding:24px 40px;background-color:#060C1C;border-radius:0 0 24px 24px;">
  <p style="margin:0 0 8px;${FONT}font-size:14px;line-height:1.6;color:#F3F8FF;">${escapeHtml(SITE_CONTENT.ar.tagline)} &nbsp;·&nbsp; <a href="${siteUrl().href}" dir="ltr" style="color:#F3F8FF;text-decoration:none;">${siteUrl().host}</a></p>
  <p style="margin:0;${FONT}font-size:13px;line-height:1.7;color:#A9AFBB;">${escapeHtml(note)}</p>
</td></tr>`

export const renderEmail = (content: EmailContent): string => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(content.title)}</title>
<style>
@media (max-width:640px){
  .mc-pad{padding-left:24px!important;padding-right:24px!important}
  .mc-title{font-size:28px!important}
  .mc-btn{width:100%!important}
}
</style>
<style>
.mc-dark{background-image:repeating-linear-gradient(33.5deg,transparent 0,transparent 16px,rgba(255,255,255,.035) 18px,rgba(255,255,255,.035) 34px,transparent 36px),linear-gradient(35deg,#000000 0%,#2B2B2B 100%)!important}
</style>
</head>
<body style="margin:0;padding:0;background-color:#EEEEEE;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(content.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#EEEEEE" dir="rtl" style="background-color:#EEEEEE;"><tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;text-align:right;">
${head(content)}
<tr><td class="mc-pad" bgcolor="#FFFFFF" style="padding:40px;background-color:#FFFFFF;">
${content.body}${buttons(content)}
</td></tr>
${footer(content.note)}
</table>
</td></tr></table>
</body>
</html>`
