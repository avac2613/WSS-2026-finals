import mongoose, { Schema, type Model } from 'mongoose'

export type PointAccountDocument = {
  userId: string
  balance: number
  createdAt: Date
  updatedAt: Date
}

const PointAccountSchema = new Schema<PointAccountDocument>(
  {
    userId: { type: String, required: true, unique: true },
    balance: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true, collection: 'point_accounts' },
)

const PointAccount: Model<PointAccountDocument> =
  (mongoose.models.PointAccount as Model<PointAccountDocument> | undefined) ??
  mongoose.model<PointAccountDocument>('PointAccount', PointAccountSchema)

export default PointAccount
