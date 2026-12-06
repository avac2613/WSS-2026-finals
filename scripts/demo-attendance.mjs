/* 발표 시연용 (선택 사항): '어제까지 6일 연속 출석'한 상태로 만들어 주는 스크립트
   → 발표 중에 출석체크 버튼을 누르면 '7일 연속 보너스'를 바로 보여 줄 수 있어요.

   실행 (프로젝트 폴더에서, 새로 가입한 시연용 계정의 이메일로)
   node --env-file=.env.local scripts/demo-attendance.mjs 내이메일@example.com

   - 앱과 똑같은 형식으로 출석 기록 · 포인트 내역 · 잔액을 넣어요. (하루 10P씩)
   - 출석 기록이 하나도 없는 계정에서만 동작해요. (기존 기록이 꼬이지 않게) */
import mongoose from 'mongoose'

const DAYS = 6 // 어제까지 며칠 연속으로 만들지
const POINTS_PER_DAY = 10
const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
const kstDate = (time) =>
  new Date(time + KST_OFFSET_MS).toISOString().slice(0, 10)

const email = process.argv[2]?.trim().toLowerCase()
if (!email) {
  console.log(
    '사용법: node --env-file=.env.local scripts/demo-attendance.mjs 이메일',
  )
  process.exit(1)
}
if (!process.env.MONGODB_URI) {
  console.log(
    'MONGODB_URI가 없어요. --env-file=.env.local 을 붙여서 실행해 주세요.',
  )
  process.exit(1)
}

await mongoose.connect(process.env.MONGODB_URI)
const db = mongoose.connection.db

const user = await db.collection('users').findOne({ email })
if (!user) {
  console.log(
    `${email} 로 가입한 회원이 없어요. 먼저 사이트에서 회원가입해 주세요.`,
  )
  await mongoose.disconnect()
  process.exit(1)
}

const already = await db.collection('attendances').findOne({ userId: user._id })
if (already) {
  console.log(
    '이미 출석 기록이 있는 계정이에요. 새로 가입한 계정으로 실행해 주세요.',
  )
  await mongoose.disconnect()
  process.exit(1)
}

// 6일 전부터 어제까지 하루씩: 출석 기록 + 포인트 지급 + 내역
for (let daysAgo = DAYS; daysAgo >= 1; daysAgo--) {
  const time = Date.now() - daysAgo * DAY_MS
  const streak = DAYS - daysAgo + 1

  await db.collection('attendances').insertOne({
    userId: user._id,
    date: kstDate(time),
    streak,
    points: POINTS_PER_DAY,
    createdAt: new Date(time),
  })
  const account = await db
    .collection('point_accounts')
    .findOneAndUpdate(
      { userId: String(user._id) },
      {
        $inc: { balance: POINTS_PER_DAY },
        $set: { updatedAt: new Date(time) },
        $setOnInsert: { createdAt: new Date(time) },
      },
      { upsert: true, returnDocument: 'after' },
    )
  await db.collection('point_transactions').insertOne({
    userId: String(user._id),
    delta: POINTS_PER_DAY,
    balanceAfter: account.balance,
    type: 'attendance',
    description: streak > 1 ? `출석체크 (${streak}일 연속)` : '출석체크',
    referenceId: null,
    createdAt: new Date(time),
  })
}

console.log(
  `${user.name}님: 어제까지 ${DAYS}일 연속 출석으로 만들었어요. 오늘 출석하면 7일 보너스!`,
)
await mongoose.disconnect()
