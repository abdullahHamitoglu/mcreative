import type { Metadata } from 'next'
import { LegalPage, legalMetadata } from '@/components/site/LegalPage'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return legalMetadata((await params).locale, 'privacy')
}

export default async function PrivacyPage({ params }: Props) {
  return <LegalPage locale={(await params).locale} page="privacy" />
}
