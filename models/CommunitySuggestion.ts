import mongoose, { Schema, type Model, type Types } from 'mongoose'

export type CommunitySuggestionDocument = {
  _id: Types.ObjectId
  materialId: Types.ObjectId
  authorId: string
  authorName: string
  content: string
  status: 'pending' | 'accepted' | 'rejected'
  rewardPoints: number
  acceptedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

const CommunitySuggestionSchema = new Schema<CommunitySuggestionDocument>(
  {
    materialId: { type: Schema.Types.ObjectId, required: true, index: true },
    authorId: { type: String, required: true },
    authorName: { type: String, required: true, trim: true, maxlength: 40 },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending', index: true },
    rewardPoints: { type: Number, default: 0, min: 0 },
    acceptedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'community_suggestions' },
)

// 작성자 한 명이 같은 자료에 대기 중인 수정 의견을 여러 개 등록하지 못하게 합니다.
CommunitySuggestionSchema.index(
  { materialId: 1, authorId: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } },
)

const CommunitySuggestion: Model<CommunitySuggestionDocument> =
  (mongoose.models.CommunitySuggestion as Model<CommunitySuggestionDocument> | undefined) ??
  mongoose.model<CommunitySuggestionDocument>('CommunitySuggestion', CommunitySuggestionSchema)

export default CommunitySuggestion
