import mongoose, { Schema, type Model, type Types } from 'mongoose'

export type CommentReportDocument = {
  _id: Types.ObjectId
  commentId: Types.ObjectId
  reporterId: string
  reason: string
  createdAt: Date
}

const CommentReportSchema = new Schema<CommentReportDocument>(
  {
    commentId: { type: Schema.Types.ObjectId, required: true },
    reporterId: { type: String, required: true },
    reason: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'comment_reports' },
)
CommentReportSchema.index({ commentId: 1, reporterId: 1 }, { unique: true })

const CommentReport: Model<CommentReportDocument> =
  (mongoose.models.CommentReport as Model<CommentReportDocument> | undefined) ??
  mongoose.model<CommentReportDocument>('CommentReport', CommentReportSchema)

export default CommentReport
