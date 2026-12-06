import type { Metadata } from 'next'
import SummaryResultView from '@/features/summary/components/SummaryResultView'

export const metadata: Metadata = { title: '요약 결과' }

export default function AiResultPage() {
  return <SummaryResultView />
}
