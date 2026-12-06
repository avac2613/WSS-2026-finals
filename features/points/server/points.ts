import 'server-only'
import type { ClientSession } from 'mongoose'
import connectMongoDB from '@/lib/mongodb'
import PointAccount from '@/models/PointAccount'
import PointTransaction, {
  type PointTransactionType,
} from '@/models/PointTransaction'

export class InsufficientPointsError extends Error {
  constructor() {
    super('보유 포인트가 부족합니다.')
    this.name = 'InsufficientPointsError'
  }
}

/** 팀 공통 포인트 잔액 조회. 출석·후원·구매·수정 의견 보상에서 함께 사용합니다. */
export async function getPointBalance(userId: string) {
  await connectMongoDB()
  const account = await PointAccount.findOne({ userId })
    .select('balance')
    .lean()
  return account?.balance ?? 0
}

/**
 * 팀 공통 포인트 변경 함수.
 * amount는 적립이면 양수, 차감이면 음수입니다. 차감은 잔액 조건을 포함한 원자적 업데이트로 처리합니다.
 */
export async function changePoints(
  input: {
    userId: string
    amount: number
    type: PointTransactionType
    description: string
    referenceId?: string | null
  },
  session?: ClientSession,
) {
  const amount = input.amount
  if (!Number.isSafeInteger(amount) || amount === 0) {
    throw new Error('포인트 변경 값이 올바르지 않습니다.')
  }
  await connectMongoDB()

  let account: { balance: number } | null
  if (amount < 0) {
    account = await PointAccount.findOneAndUpdate(
      { userId: input.userId, balance: { $gte: Math.abs(amount) } },
      { $inc: { balance: amount } },
      { returnDocument: 'after', ...(session ? { session } : {}) },
    )
      .select('balance')
      .lean()
    if (!account) throw new InsufficientPointsError()
  } else {
    try {
      account = await PointAccount.findOneAndUpdate(
        { userId: input.userId },
        { $inc: { balance: amount }, $setOnInsert: { userId: input.userId } },
        {
          returnDocument: 'after',
          upsert: true,
          setDefaultsOnInsert: true,
          ...(session ? { session } : {}),
        },
      )
        .select('balance')
        .lean()
    } catch (error) {
      // 처음 적립이 동시에 두 번 들어와 unique index 충돌이 나면 기존 계정에 다시 적립합니다.
      if (
        session ||
        !(
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === 11000
        )
      )
        throw error
      account = await PointAccount.findOneAndUpdate(
        { userId: input.userId },
        { $inc: { balance: amount } },
        { returnDocument: 'after' },
      )
        .select('balance')
        .lean()
    }
  }

  if (!account) throw new Error('포인트 잔액을 변경하지 못했습니다.')

  try {
    const transaction = {
      userId: input.userId,
      delta: amount,
      balanceAfter: account.balance,
      type: input.type,
      description: input.description,
      referenceId: input.referenceId ?? null,
    }
    if (session) {
      await PointTransaction.create([transaction], { session })
    } else {
      await PointTransaction.create(transaction)
    }
  } catch (error) {
    // 트랜잭션 안에서는 호출자가 전체 작업을 롤백합니다.
    if (session) throw error
    // 트랜잭션을 사용하지 않는 기존 호출은 원장 기록 실패 시 잔액을 보정합니다.
    if (amount < 0) {
      await PointAccount.updateOne(
        { userId: input.userId },
        { $inc: { balance: -amount } },
      )
    } else {
      await PointAccount.updateOne(
        { userId: input.userId, balance: { $gte: amount } },
        { $inc: { balance: -amount } },
      )
    }
    throw error
  }

  return account.balance
}

export async function getPointHistory(userId: string, limit = 30) {
  await connectMongoDB()
  const rows = await PointTransaction.find({ userId })
    .sort({ createdAt: -1 })
    .limit(Math.min(Math.max(limit, 1), 100))
    .lean()
  return rows.map((row) => ({
    id: String(row._id),
    delta: row.delta,
    balanceAfter: row.balanceAfter,
    type: row.type,
    description: row.description,
    createdAt: new Date(row.createdAt).toISOString(),
  }))
}
