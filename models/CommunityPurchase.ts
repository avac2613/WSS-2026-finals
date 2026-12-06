import mongoose, { Schema, type Model, type Types } from 'mongoose'

export type CommunityPurchaseDocument = {
  _id: Types.ObjectId
  materialId: Types.ObjectId
  buyerId: string
  sellerId: string
  pricePoints: number
  createdAt: Date
}

const CommunityPurchaseSchema = new Schema<CommunityPurchaseDocument>(
  {
    materialId: { type: Schema.Types.ObjectId, required: true },
    buyerId: { type: String, required: true },
    sellerId: { type: String, required: true },
    pricePoints: { type: Number, required: true, min: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'community_purchases' },
)
CommunityPurchaseSchema.index({ materialId: 1, buyerId: 1 }, { unique: true })
CommunityPurchaseSchema.index({ buyerId: 1, createdAt: -1 })

const CommunityPurchase: Model<CommunityPurchaseDocument> =
  (mongoose.models.CommunityPurchase as Model<CommunityPurchaseDocument> | undefined) ??
  mongoose.model<CommunityPurchaseDocument>('CommunityPurchase', CommunityPurchaseSchema)

export default CommunityPurchase
