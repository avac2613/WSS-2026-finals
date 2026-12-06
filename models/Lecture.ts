import mongoose, { Schema, type Model } from 'mongoose'

export interface LectureDocument {
  title: string
  fileName: string
  category: string
  content: string
  summary: string
  tags: string[]
  author: string
  createdAt: Date
  updatedAt: Date
}

const LectureSchema = new Schema<LectureDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    fileName: { type: String, default: '' },
    category: {
      type: String,
      required: true,
      trim: true,
      default: '미분류',
      maxlength: 80,
    },
    content: { type: String, default: '' },
    summary: { type: String, required: true, trim: true },
    // AI가 뽑은 주제 태그 (커뮤니티 검색·필터용)
    tags: { type: [String], default: [], index: true },
    author: { type: String, default: 'guest', trim: true },
  },
  { timestamps: true },
)

LectureSchema.index({ author: 1, updatedAt: -1 })
const Lecture: Model<LectureDocument> =
  (mongoose.models.Lecture as Model<LectureDocument> | undefined) ??
  mongoose.model<LectureDocument>('Lecture', LectureSchema)

export default Lecture
