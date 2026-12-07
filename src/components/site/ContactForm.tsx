'use client'

import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react'
import { submitInquiry, type InquiryResult } from '@/app/(frontend)/actions'
import type { Dictionary } from '@/i18n/dictionary'
import type { Locale } from '@/i18n/locales'
import { isTopic, parseInquiry, type InquiryField, type Topic } from '@/lib/inquiry'
import { TOPIC_EVENT } from './CtaLink'

const FIELDS: InquiryField[] = ['name', 'contact']

export function ContactForm({
  dict,
  locale,
  price,
  defaultTopic = 'idea',
  source,
}: {
  dict: Dictionary['form']
  locale: Locale
  price: string
  /** The topic that is selected when the page opens (the article pages ask for help). */
  defaultTopic?: Topic
  /** Where the form is: sent with the request, e.g. "article:logo-mistakes". */
  source?: string
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [invalid, setInvalid] = useState<InquiryField[]>([])
  const [status, setStatus] = useState('')
  const [pending, startTransition] = useTransition()

  const field = (name: string) => formRef.current?.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null

  // The call-to-action buttons around the page choose the topic and move focus here.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const onTopic = (e: Event) => {
      const topic = (e as CustomEvent<unknown>).detail
      const select = field('topic')
      if (select && isTopic(topic)) select.value = topic
      clearTimeout(timer)
      timer = setTimeout(() => field('name')?.focus({ preventScroll: true }), 400)
    }
    window.addEventListener(TOPIC_EVENT, onTopic)
    return () => {
      clearTimeout(timer)
      window.removeEventListener(TOPIC_EVENT, onTopic)
    }
  }, [])

  const showInvalid = (fields: InquiryField[]) => {
    setInvalid(fields)
    if (fields.length) field(fields[0])?.focus()
  }

  const finish = (result: InquiryResult) => {
    if (result.status === 'invalid') return showInvalid(result.fields)
    if (result.status === 'ok') formRef.current?.reset()
    setStatus({ ok: dict.success, limited: dict.tooMany, error: dict.failure }[result.status])
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (pending) return
    const data = new FormData(e.currentTarget)
    setStatus('')
    const { invalid: found } = parseInquiry(data)
    showInvalid(found)
    if (found.length) return
    startTransition(async () => {
      try {
        finish(await submitInquiry(locale, data))
      } catch {
        setStatus(dict.failure)
      }
    })
  }

  const onInput = (name: InquiryField) => () => setInvalid((prev) => (prev.includes(name) ? prev.filter((f) => f !== name) : prev))

  const text = {
    name: { label: dict.name, placeholder: dict.namePlaceholder, error: dict.errorName, autoComplete: 'name' },
    contact: { label: dict.contact, placeholder: dict.contactPlaceholder, error: dict.errorContact, autoComplete: 'email' },
  }

  return (
    <form ref={formRef} id="contact-form" className="form" noValidate onSubmit={onSubmit}>
      {FIELDS.map((name) => {
        const isInvalid = invalid.includes(name)
        return (
          <label key={name} className="field">
            <span className="lbl">
              {text[name].label} <span className="req">*</span>
            </span>
            <input
              id={`field-${name}`}
              name={name}
              type="text"
              className="input"
              required
              autoComplete={text[name].autoComplete}
              placeholder={text[name].placeholder}
              aria-describedby={`error-${name}`}
              aria-invalid={isInvalid || undefined}
              onInput={onInput(name)}
            />
            <span id={`error-${name}`} className="err" role="alert" hidden={!isInvalid}>
              {isInvalid && text[name].error}
            </span>
          </label>
        )
      })}
      <label className="field">
        <span className="lbl">{dict.topic}</span>
        <select id="field-topic" name="topic" className="input" defaultValue={defaultTopic}>
          <option value="idea">{dict.topicIdea}</option>
          <option value="ai">{dict.topicAi}</option>
          <option value="vibe">{dict.topicVibe.replace('{price}', price)}</option>
          <option value="help">{dict.topicHelp}</option>
        </select>
      </label>
      <label className="field">
        <span className="lbl">{dict.brief}</span>
        <textarea id="field-brief" name="brief" rows={4} className="input" placeholder={dict.briefPlaceholder} maxLength={4000} />
      </label>
      {source && <input type="hidden" name="source" value={source} />}
      {/* Honeypot: people never see it, form-filling bots do. */}
      <input className="sr-only" name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button type="submit" className="btn btn-primary" aria-disabled={pending}>
        {pending ? dict.sending : dict.submit}
      </button>
      <p id="form-status" className="form-status" role="status" hidden={!status}>
        {status}
      </p>
    </form>
  )
}
