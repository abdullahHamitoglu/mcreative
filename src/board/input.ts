import { z } from 'zod'
import { COMMENT_STATUSES } from '../collections/Boards'

export const ITEM_STATUSES = ['decide', 'doing', 'sched', 'later', 'done', 'off'] as const

const short = z.string().max(400).optional()
const long = z.string().max(6000).optional()
const color = z.string().regex(/^#[0-9a-f]{3,8}$/i)

const idea = z.object({
  n: z.number().int().positive(),
  g: z.string().max(200),
  s: z.enum(ITEM_STATUSES),
  t: z.string().min(1).max(400),
  d: long,
  need: long,
  rec: long,
  who: short,
  date: short,
  ph: short,
  flag: short,
  top: z.number().optional(),
  o: z.array(z.string().min(1).max(200)).max(12).optional(),
  /** The question still open after the owner already answered, and when it was asked. */
  ask: z.object({ t: z.string().min(1).max(400), at: z.string().datetime({ offset: true }) }).optional(),
  /** The owner's last decision as the team recorded it, also when it was said in the chat. */
  dec: z.object({ t: z.string().min(1).max(400), at: z.string().datetime({ offset: true }) }).optional(),
  /** Waits for a person, not for the team of agents. */
  you: z.boolean().optional(),
  text: z.string().max(60_000).optional(),
  img: z.string().regex(/^data:image\/(webp|png|jpeg);base64,[\w+/=]+$/).optional(),
  src: z.array(z.tuple([z.string().max(300), z.string().url().startsWith('https://')])).max(30).optional(),
})

/** What the sync script may publish. Unknown fields (such as local files) are dropped. */
export const boardInput = z.object({
  title: z.string().trim().min(1).max(120),
  data: z
    .object({
      updated: z.string().max(40),
      theme: z.object({
        font: z.enum(['ko', 'alexandria']),
        accent: color,
        ink: color,
        press: color,
        focus: color,
        bg: color,
        fg: color,
        soft: color,
        muted: color,
        border: color,
      }),
      ideas: z.array(idea).min(1).max(500),
    })
    .refine(({ ideas }) => new Set(ideas.map(({ n }) => n)).size === ideas.length, 'item numbers must be unique')
    .refine((data) => !/\/Users\/|file:\/\//.test(JSON.stringify(data)), 'local paths are not allowed'),
})
export type BoardData = z.infer<typeof boardInput>['data']

const entryBase = { id: z.string().uuid(), n: z.number().int().positive() }
export const entryInput = z.discriminatedUnion('type', [
  z.object({ ...entryBase, type: z.literal('comment'), text: z.string().trim().min(1).max(4000) }),
  z.object({ ...entryBase, type: z.literal('decision'), text: z.string().trim().min(1).max(200) }),
  z.object({ ...entryBase, type: z.literal('executed'), text: z.string().trim().max(4000).optional() }),
])

const objectId = z.string().regex(/^[0-9a-f]{24}$/)
export const undoInput = z.object({ id: objectId })

export const replyInput = z.object({
  id: objectId,
  status: z.enum(COMMENT_STATUSES),
  reply: z.string().trim().max(4000),
  /** The `undone` value the agent saw: refuses the reply when the owner changed their mind since. */
  undone: z.boolean().optional(),
})
