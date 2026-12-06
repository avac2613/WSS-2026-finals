import mongoose, { Schema, type Model, type Types } from 'mongoose'

export type CommunityMaterialDocument = {
  _id: Types.ObjectId
  ownerId: string
  ownerName: string
  title: string
  category: string
  tags: string[]
  summary: string
  pricePoints: number
  isPublic: boolean
  purchaseCount: number
  verificationCount: number
  createdAt: Date
  updatedAt: Date
}

const CommunityMaterialSchema = new Schema<CommunityMaterialDocument>(
  {
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true, trim: true, maxlength: 40 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    tags: { type: [String], default: [], validate: (items: string[]) => items.length <= 8 },
    summary: { type: String, required: true, trim: true, maxlength: 50000 },
    pricePoints: { type: Number, required: true, min: 0, max: 100000, default: 0 },
    isPublic: { type: Boolean, default: true, index: true },
    purchaseCount: { type: Number, default: 0, min: 0 },
    verificationCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, collection: 'community_materials' },
)

CommunityMaterialSchema.index({ isPublic: 1, updatedAt: -1 })
CommunityMaterialSchema.index({ tags: 1, isPublic: 1 })

const CommunityMaterial: Model<CommunityMaterialDocument> =
  (mongoose.models.CommunityMaterial as Model<CommunityMaterialDocument> | undefined) ??
  mongoose.model<CommunityMaterialDocument>('CommunityMaterial', CommunityMaterialSchema)

export default CommunityMaterial
