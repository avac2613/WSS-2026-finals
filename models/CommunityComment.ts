import mongoose, { Schema, type Model, type Types } from 'mongoose'

export type CommunityCommentDocument = {
  _id: Types.ObjectId
  materialId: Types.ObjectId
  authorId: string
  authorName: string
  content: string
  reportCount: number
  hidden: boolean
  createdAt: Date
}

const CommunityCommentSchema = new Schema<CommunityCommentDocument>(
  {
    materialId: { type: Schema.Types.ObjectId, required: true },
    authorId: { type: String, required: true, index: true },
    authorName: { type: String, required: true, trim: true, maxlength: 40 },
    content: { type: String, required: true, trim: true, maxlength: 500 },
    reportCount: { type: Number, default: 0, min: 0 },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'community_comments' },
)
CommunityCommentSchema.index({ materialId: 1, createdAt: -1 })

const CommunityComment: Model<CommunityCommentDocument> =
  (mongoose.models.CommunityComment as Model<CommunityCommentDocument> | undefined) ??
  mongoose.model<CommunityCommentDocument>('CommunityComment', CommunityCommentSchema)

export default CommunityComment
