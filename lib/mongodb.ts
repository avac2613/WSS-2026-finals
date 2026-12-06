import dns from 'node:dns'
import mongoose from 'mongoose'

if (process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
}

type MongooseCache = {
  conn: typeof mongoose | null
  promise: Promise<typeof mongoose> | null
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined
}

const cached: MongooseCache = global.mongooseCache ?? {
  conn: null,
  promise: null,
}
global.mongooseCache = cached

export default async function connectMongoDB() {
  if (cached.conn) return cached.conn

  // 빌드 중에는 검사하지 않고, 실제로 DB에 연결할 때만 확인 (Vercel 빌드 실패 방지)
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error(
      '환경 변수 MONGODB_URI가 설정되지 않았습니다. .env.local 파일(배포 시 Vercel 환경 변수)을 확인해 주세요.',
    )
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri).catch((error) => {
      cached.promise = null
      throw error
    })
  }
  cached.conn = await cached.promise
  return cached.conn
}
