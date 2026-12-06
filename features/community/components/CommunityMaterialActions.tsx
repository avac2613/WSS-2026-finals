'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button, { LinkButton } from '@/components/ui/Button/Button'
import Modal from '@/components/ui/Modal/Modal'
import { useToast } from '@/components/ui/Toast/Toast'
import styles from './CommunityMaterialActions.module.css'

type Props = {
  materialId: string
  title: string
  pricePoints: number
  hasAccess: boolean
  isOwner: boolean
  isLoggedIn: boolean
  balance: number
}

export default function CommunityMaterialActions({
  materialId,
  title,
  pricePoints,
  hasAccess,
  isOwner,
  isLoggedIn,
  balance,
}: Props) {
  const router = useRouter()
  const { showToast } = useToast()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function purchase() {
    setLoading(true)
    try {
      const response = await fetch(`/api/community/materials/${materialId}/purchase`, { method: 'POST' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || '구매에 실패했습니다.')
      setOpen(false)
      showToast(data.alreadyPurchased ? '이미 구매한 자료입니다.' : '자료를 구매했습니다.', 'success')
      router.refresh()
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : '구매에 실패했습니다.', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (isOwner) return <span className={styles.owner}>내가 공개한 자료</span>
  if (hasAccess) return <span className={styles.access}>전체 내용 이용 가능</span>
  if (!isLoggedIn) return <LinkButton href="/login" size="sm">로그인 후 구매</LinkButton>

  return (
    <>
      <div className={styles.purchaseBox}>
        <span className={styles.balance}>보유 {balance.toLocaleString('ko-KR')} P</span>
        <Button size="sm" onClick={() => setOpen(true)} disabled={balance < pricePoints}>
          {balance < pricePoints ? '포인트 부족' : `${pricePoints.toLocaleString('ko-KR')} P로 구매`}
        </Button>
        {balance < pricePoints && <LinkButton href="/points" variant="ghost" size="sm">포인트 모으기</LinkButton>}
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="자료를 구매할까요?"
        description="구매가 완료되면 이 자료의 전체 요약 내용을 열람할 수 있습니다."
        confirmLabel="구매하기"
        onConfirm={purchase}
        loading={loading}
      >
        <div className={styles.confirmInfo}>
          <strong>{title}</strong>
          <p>차감 포인트 <b>{pricePoints.toLocaleString('ko-KR')} P</b></p>
          <p>구매 후 잔액 <b>{(balance - pricePoints).toLocaleString('ko-KR')} P</b></p>
        </div>
      </Modal>
    </>
  )
}
