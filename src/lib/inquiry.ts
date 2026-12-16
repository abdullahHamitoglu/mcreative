export const TOPICS = ['idea', 'ai', 'vibe'] as const
export type Topic = (typeof TOPICS)[number]

/** For the team: admin and notification email. Visitors see the texts of the dictionaries. */
export const TOPIC_LABELS: Record<Topic, string> = {
  idea: 'منتج رقمي أو شراكة تقنية',
  ai: 'ذكاء اصطناعي',
  vibe: 'Vibe Coding',
}

export interface InquiryInput {
  name: string
  contact: string
  topic: Topic
  brief: string
}

export type InquiryField = 'name' | 'contact'

const LIMITS = { name: 120, contact: 200, brief: 4000 } as const

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^\+?[\d\s().-]+$/

export const isEmail = (value: string): boolean => EMAIL.test(value)

export const isTopic = (value: unknown): value is Topic => (TOPICS as readonly unknown[]).includes(value)

/** An email address, or a phone/WhatsApp number with at least 7 digits. */
export function isContact(value: string): boolean {
  if (isEmail(value)) return true
  const digits = value.replace(/\D/g, '').length
  return PHONE.test(value) && digits >= 7 && digits <= 15
}

const read = (data: FormData, key: string, max: number): string => {
  const value = data.get(key)
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/** Shared by the browser (instant feedback) and the server action (the check that counts). */
export function parseInquiry(data: FormData): { value: InquiryInput; invalid: InquiryField[] } {
  const topic = data.get('topic')
  const value: InquiryInput = {
    name: read(data, 'name', LIMITS.name),
    contact: read(data, 'contact', LIMITS.contact),
    topic: isTopic(topic) ? topic : 'idea',
    brief: read(data, 'brief', LIMITS.brief),
  }
  const invalid: InquiryField[] = [...(value.name ? [] : ['name' as const]), ...(isContact(value.contact) ? [] : ['contact' as const])]
  return { value, invalid }
}
