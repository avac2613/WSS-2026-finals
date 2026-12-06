import 'server-only'
import connectMongoDB from '@/lib/mongodb'
import PointTransaction, { type PointTransactionType } from '@/models/PointTransaction'
import {
  changePoints,
  getPointBalance,
  InsufficientPointsError,
} from '@/features/points/server/points'

/* 포인트 지급·차감 (화면·출석·결제용 이름)
   실제 저장은 features/points/server/points.ts의 changePoints 한 곳으로 모음
   → 출석·결제·자료 구매·수정 의견 보상이 같은 잔액(point_accounts)을 씀 */

export async function getBalance(userId: string) {
  return getPointBalance(userId)
}

export async function addPoints(
  userId: string,
  amount: number,
  reason: string,
  type: PointTransactionType = 'admin',
) {
  checkAmount(amount)
  return changePoints({ userId, amount, type, description: reason })
}

export async function spendPoints(
  userId: string,
  amount: number,
  reason: string,
  type: PointTransactionType = 'admin',
) {
  checkAmount(amount)
  try {
    await changePoints({ userId, amount: -amount, type, description: reason })
    return true
  } catch (error) {
    if (error instanceof InsufficientPointsError) return false
    throw error
  }
}

function checkAmount(amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`포인트는 1 이상의 정수여야 해요. (받은 값: ${amount})`)
  }
}

const HISTORY_PAGE_SIZE = 10

export type PointHistoryItem = {
  id: string
  amount: number
  reason: string
  balanceAfter: number
  createdAt: string
}

export async function getPointHistory(
  userId: string,
  page: number,
  pageSize = HISTORY_PAGE_SIZE,
) {
  await connectMongoDB()

  const total = await PointTransaction.countDocuments({ userId })
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages)

  const docs = await PointTransaction.find({ userId })
    .sort({ createdAt: -1, _id: -1 })
    .skip((current - 1) * pageSize)
    .limit(pageSize)
    .lean()

  const items: PointHistoryItem[] = docs.map((doc) => ({
    id: String(doc._id),
    amount: doc.delta,
    reason: doc.description,
    balanceAfter: doc.balanceAfter,
    createdAt: new Date(doc.createdAt).toISOString(),
  }))
  return { items, page: current, totalPages }
}
