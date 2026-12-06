import 'server-only'
import mongoose, { Schema, type Model, type Types } from 'mongoose'
import connectMongoDB from '@/lib/mongodb'

/* 출석 기능의 DB 모델
   - attendances : 출석한 날마다 1줄
   포인트 잔액·내역은 models/PointAccount.ts, models/PointTransaction.ts (팀 공통) */

/* ---------- 출석 ---------- */
export type AttendanceDoc = {
  userId: Types.ObjectId
  date: string // 한국 날짜 'YYYY-MM-DD'
  streak: number // 이 날까지 며칠 연속으로 출석했는지
  points: number // 이 날 받은 포인트
  createdAt: Date
}

const AttendanceSchema = new Schema<AttendanceDoc>({
  userId: { type: Schema.Types.ObjectId, required: true },
  date: { type: String, required: true },
  streak: { type: Number, required: true },
  points: { type: Number, required: true },
  createdAt: { type: Date, required: true, default: Date.now },
})
// 같은 회원 + 같은 날짜는 DB에 두 번 저장될 수 없음
// → 버튼을 연타하거나 요청을 동시에 보내도 하루에 1번만 출석됨
AttendanceSchema.index({ userId: 1, date: 1 }, { unique: true })

/* 개발 서버가 코드를 다시 불러와도 모델을 두 번 만들지 않도록 (features/auth/lib/db.ts와 같은 방식) */
function model<T>(name: string, schema: Schema<T>, collection: string) {
  return (
    (mongoose.models[name] as Model<T> | undefined) ??
    mongoose.model<T>(name, schema, collection)
  )
}

export const Attendance = model(
  'PointAttendance',
  AttendanceSchema,
  'attendances',
)

/* DB에 연결하고, 중복 금지(unique) 색인이 만들어질 때까지 기다림
   (색인이 없으면 '하루 1번 출석'을 DB가 막아 주지 못하므로 처음 한 번은 확인) */
let ready: Promise<void> | null = null
export async function connectPointsDb() {
  await connectMongoDB()
  ready ??= Attendance.init().then(() => undefined)
  try {
    await ready
  } catch (error) {
    ready = null // 실패했으면 다음 요청에서 다시 시도
    throw error
  }
}
