import mongoose, { Schema, type Model, type Types } from 'mongoose'

export type PointTransactionType =
  | 'attendance'
  | 'material_purchase'
  | 'correction_reward'
  | 'premium'
  | 'refund'
  | 'admin'

export type PointTransactionDocument = {
  _id: Types.ObjectId
  userId: string
  delta: number
  balanceAfter: number
  type: PointTransactionType
  description: string
  referenceId: string | null
  createdAt: Date
}

const PointTransactionSchema = new Schema<PointTransactionDocument>(
  {
    userId: { type: String, required: true, index: true },
    delta: { type: Number, required: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    type: {
      type: String,
      enum: ['attendance', 'material_purchase', 'correction_reward', 'premium', 'refund', 'admin'],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 160 },
    referenceId: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'point_transactions' },
)
PointTransactionSchema.index({ userId: 1, createdAt: -1 })

const PointTransaction: Model<PointTransactionDocument> =
  (mongoose.models.PointTransaction as Model<PointTransactionDocument> | undefined) ??
  mongoose.model<PointTransactionDocument>('PointTransaction', PointTransactionSchema)

export default PointTransaction
