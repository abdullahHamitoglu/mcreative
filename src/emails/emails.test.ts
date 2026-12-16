import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contactAction, inquiryEmail } from './inquiry'
import { resetPasswordHtml, resetPasswordUrl } from './reset-password'

const inquiry = { id: '65a', name: 'Sara', contact: 'sara@example.com', topic: 'ai', brief: 'one\ntwo', visitorLocale: 'tr' } as const

test('the inquiry email shows every field and links to the request in the admin', () => {
  const { subject, html, text } = inquiryEmail(inquiry)
  assert.equal(subject, 'طلب جديد من Sara — ذكاء اصطناعي')
  for (const part of ['Sara', 'sara@example.com', 'one<br>two', 'Türkçe', 'mailto:sara@example.com', '/admin/collections/inquiries/65a']) assert.ok(html.includes(part), part)
  for (const part of ['Sara', 'sara@example.com', 'one\ntwo', '/admin/collections/inquiries/65a']) assert.ok(text.includes(part), part)
})

test('a help request from an article names its topic and the article it came from', () => {
  const { subject, html, text } = inquiryEmail({ ...inquiry, topic: 'help', source: 'article:logo-mistakes' })
  assert.equal(subject, 'طلب جديد من Sara — مساعدة بعد مقال')
  assert.ok(html.includes('طلب مساعدة') && !html.includes('طلب شراكة'))
  for (const body of [html, text]) assert.ok(body.includes('المصدر') && body.includes('article:logo-mistakes'))
  assert.ok(!inquiryEmail(inquiry).text.includes('المصدر'))
})

test('visitor text cannot add HTML or break the subject line', () => {
  const { subject, html } = inquiryEmail({ ...inquiry, name: 'A\r\nBcc: x@y.z <img src=x>', contact: '"><a/href=//e.co>@b.co', brief: '</td><script>1</script> $& $1' })
  assert.ok(!/[\r\n]/.test(subject))
  assert.ok(!/<script|<img src=x|<a\/href/.test(html))
  assert.ok(html.includes('&lt;script&gt;1&lt;/script&gt; $&amp; $1'))
})

test('the main button fits the contact: email, WhatsApp, or a call for a local number', () => {
  assert.equal(contactAction('a@b.co?cc=x').href, 'mailto:a@b.co%3Fcc%3Dx')
  assert.equal(contactAction('+90 (555) 123 45 67').href, 'https://wa.me/905551234567')
  assert.equal(contactAction('00905551234567').href, 'https://wa.me/905551234567')
  assert.equal(contactAction('0555 123 45 67').href, 'tel:05551234567')
})

test('the password email links to the public site and escapes the name', () => {
  const url = resetPasswordUrl('abc')
  assert.equal(url, 'https://mcreative.agency/admin/reset/abc')
  const html = resetPasswordHtml({ name: '<b>x', url })
  assert.ok(html.includes(url) && html.includes('&lt;b&gt;x') && !html.includes('<b>x'))
})
