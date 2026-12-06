import 'server-only'
import { Types } from 'mongoose'
import connectMongoDB from '@/lib/mongodb'
import Quiz, { type QuizAttempt, type StoredQuestion } from '@/models/Quiz'
import type { Difficulty, PublicQuestion } from '../types'

/* 문제 세트 DB 함수
   ⚠️ 모든 조회는 { _id, owner } 로 함께 찾는다 → 남의 문제 세트 id를 알아내도 볼 수 없음 (IDOR 방지) */

function ownerFilter(id: string, userId: string) {
  if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId))
    return null
  return { _id: new Types.ObjectId(id), owner: new Types.ObjectId(userId) }
}

export async function createQuiz(input: {
  owner: string
  title: string
  fileName: string
  auto: boolean
  difficulty: Difficulty
  questions: StoredQuestion[]
}) {
  await connectMongoDB()
  const doc = await Quiz.create({
    ...input,
    owner: new Types.ObjectId(input.owner),
  })
  return String(doc._id)
}

/** 풀이 화면용: 정답·해설을 DB에서 아예 꺼내지 않음 */
export async function getQuizForSolve(id: string, userId: string) {
  const filter = ownerFilter(id, userId)
  if (!filter) return null
  await connectMongoDB()
  const doc = await Quiz.findOne(filter)
    .select('title fileName difficulty questions.type questions.question questions.choices')
    .lean()
  if (!doc) return null
  return {
    id: String(doc._id),
    title: doc.title,
    fileName: doc.fileName,
    difficulty: doc.difficulty,
    questions: doc.questions.map(
      (q): PublicQuestion => ({
        type: q.type,
        question: q.question,
        choices: q.choices ?? [],
      }),
    ),
  }
}

/** 채점·결과 화면용 (정답 포함) */
export async function getQuizFull(id: string, userId: string) {
  const filter = ownerFilter(id, userId)
  if (!filter) return null
  await connectMongoDB()
  const doc = await Quiz.findOne(filter).lean()
  if (!doc) return null
  return {
    id: String(doc._id),
    title: doc.title,
    fileName: doc.fileName,
    difficulty: doc.difficulty,
    questions: doc.questions,
    lastAttempt: doc.lastAttempt ?? null,
  }
}

export async function saveAttempt(
  id: string,
  userId: string,
  attempt: QuizAttempt,
) {
  const filter = ownerFilter(id, userId)
  if (!filter) return false
  await connectMongoDB()
  const res = await Quiz.updateOne(filter, { $set: { lastAttempt: attempt } })
  return res.matchedCount === 1
}

export async function listMyQuizzes(userId: string, limit = 10) {
  if (!Types.ObjectId.isValid(userId)) return []
  await connectMongoDB()
  const docs = await Quiz.find({ owner: new Types.ObjectId(userId) })
    .select('title questions.type lastAttempt.score createdAt')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean()
  return docs.map((d) => ({
    id: String(d._id),
    title: d.title,
    count: d.questions.length,
    score: d.lastAttempt?.score ?? null,
    createdAt: new Date(d.createdAt).toISOString(),
  }))
}
