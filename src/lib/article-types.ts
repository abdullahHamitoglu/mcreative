export const ARTICLE_CATEGORIES = ['branding', 'social-media', 'web', 'marketing', 'ai'] as const
export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number]

export const isArticleCategory = (value: unknown): value is ArticleCategory =>
  (ARTICLE_CATEGORIES as readonly unknown[]).includes(value)

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
