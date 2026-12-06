'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import { useToast } from '@/components/ui/Toast/Toast'
import styles from './CommunityMineList.module.css'

type Material = {
  id: string
  title: string
  category: string
  tags: string[]
  pricePoints: number
  isPublic: boolean
  purchaseCount: number
  verificationCount: number
  pendingSuggestions: number
  createdAt: string
}

export default function CommunityMineList({ materials: initial }: { materials: Material[] }) {
  const [materials, setMaterials] = useState(initial)
  const [busyId, setBusyId] = useState('')
  const router = useRouter()
  const { showToast } = useToast()

  async function toggle(item: Material) {
    setBusyId(item.id)
    try {
      const response = await fetch(`/api/community/materials/${item.id}/visibility`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: !item.isPublic }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || '공개 상태를 변경하지 못했습니다.')
      setMaterials((current) => current.map((row) => row.id === item.id ? { ...row, isPublic: !row.isPublic } : row))
      showToast(item.isPublic ? '자료를 비공개로 전환했습니다.' : '자료를 다시 공개했습니다.', 'success')
      router.refresh()
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : '변경에 실패했습니다.', 'error')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className={styles.grid}>
      {materials.map((item) => (
        <Card key={item.id} title={item.title} description={`${item.category} · ${new Date(item.createdAt).toLocaleDateString('ko-KR')}`}>
          <div className={styles.tags}>{item.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
          <div className={styles.stats}>
            <span>{item.pricePoints === 0 ? '무료' : `${item.pricePoints.toLocaleString('ko-KR')} P`}</span>
            <span>구매 {item.purchaseCount}</span>
            <span>검증 {item.verificationCount}</span>
          </div>
          <p className={styles.pending}>대기 중인 수정 의견 <strong>{item.pendingSuggestions}건</strong></p>
          <div className={styles.actions}>
            <Link href={`/community/${item.id}`}>상세 보기</Link>
            <Button size="sm" variant="secondary" loading={busyId === item.id} onClick={() => toggle(item)}>
              {item.isPublic ? '비공개 전환' : '다시 공개'}
            </Button>
          </div>
          <span className={item.isPublic ? styles.public : styles.private}>{item.isPublic ? '공개 중' : '비공개'}</span>
        </Card>
      ))}
    </div>
  )
}
