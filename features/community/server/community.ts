import 'server-only'
import { Types } from 'mongoose'
import connectMongoDB from '@/lib/mongodb'
import CommunityMaterial, { type CommunityMaterialDocument } from '@/models/CommunityMaterial'
import CommunityPurchase from '@/models/CommunityPurchase'
import CommunitySuggestion from '@/models/CommunitySuggestion'

export const COMMUNITY_PAGE_SIZE = 12
export const CORRECTION_REWARD_POINTS = 20
export const PAID_MATERIAL_PREVIEW_LENGTH = 420
export const COMMUNITY_CARD_PREVIEW_LENGTH = 180

/** 구매 전에는 요약 길이의 40%까지만 공개하고, 화면별 최대 미리보기 길이를 적용합니다. */
function createPaidPreview(summary: string, maxLength: number) {
  const previewLength = Math.min(maxLength, Math.max(1, Math.floor(summary.length * 0.4)))
  return `${summary.slice(0, previewLength)}${summary.length > previewLength ? '…' : ''}`
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function serializeMaterial(doc: CommunityMaterialDocument | Record<string, any>) {
  return {
    id: String(doc._id),
    ownerId: String(doc.ownerId),
    ownerName: String(doc.ownerName ?? '사용자'),
    title: String(doc.title),
    category: String(doc.category ?? '미분류'),
    tags: Array.isArray(doc.tags) ? doc.tags.map(String) : [],
    summary: String(doc.summary ?? ''),
    pricePoints: Number(doc.pricePoints ?? 0),
    isPublic: Boolean(doc.isPublic),
    purchaseCount: Number(doc.purchaseCount ?? 0),
    verificationCount: Number(doc.verificationCount ?? 0),
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  }
}

export async function listPublicMaterials(filters: {
  q?: string
  tag?: string
  page?: number
}) {
  await connectMongoDB()
  const query: Record<string, unknown> = { isPublic: true }
  const keyword = filters.q?.trim().slice(0, 80)
  if (keyword) {
    const regex = new RegExp(escapeRegex(keyword), 'i')
    query.$or = [
      { title: regex },
      { category: regex },
      { tags: regex },
      { summary: regex },
    ]
  }
  if (filters.tag?.trim()) query.tags = filters.tag.trim().slice(0, 30)

  const requestedPage = Number.isFinite(filters.page) ? Math.max(1, Math.floor(filters.page ?? 1)) : 1
  const total = await CommunityMaterial.countDocuments(query)
  const totalPages = Math.max(1, Math.ceil(total / COMMUNITY_PAGE_SIZE))
  const page = Math.min(requestedPage, totalPages)
  const rows = await CommunityMaterial.find(query)
    .sort({ updatedAt: -1 })
    .skip((page - 1) * COMMUNITY_PAGE_SIZE)
    .limit(COMMUNITY_PAGE_SIZE)
    .lean()

  return {
    materials: rows.map((row) => {
      const item = serializeMaterial(row as unknown as CommunityMaterialDocument)
      if (item.pricePoints > 0) {
        return { ...item, summary: createPaidPreview(item.summary, COMMUNITY_CARD_PREVIEW_LENGTH) }
      }
      return {
        ...item,
        summary: item.summary.slice(0, COMMUNITY_CARD_PREVIEW_LENGTH) + (item.summary.length > COMMUNITY_CARD_PREVIEW_LENGTH ? '…' : ''),
      }
    }),
    page,
    total,
    totalPages,
  }
}

export async function getPublicCommunityTags() {
  await connectMongoDB()
  const tags = await CommunityMaterial.distinct('tags', { isPublic: true })
  return tags
    .filter((tag): tag is string => typeof tag === 'string' && tag.length > 0)
    .sort((a, b) => a.localeCompare(b, 'ko'))
    .slice(0, 30)
}


export async function getPopularPublicTags(limit = 12) {
  await connectMongoDB()
  const rows = await CommunityMaterial.aggregate([
    { $match: { isPublic: true } },
    { $unwind: '$tags' },
    { $match: { tags: { $type: 'string', $ne: '' } } },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: Math.min(Math.max(limit, 1), 30) },
  ])
  return rows.map((row) => ({ tag: String(row._id), count: Number(row.count) }))
}

export async function getCommunityMaterialDetail(id: string, userId?: string | null) {
  if (!Types.ObjectId.isValid(id)) return null
  await connectMongoDB()
  const row = await CommunityMaterial.findById(id).lean()
  if (!row) return null
  const item = serializeMaterial(row as unknown as CommunityMaterialDocument)
  const isOwner = Boolean(userId && item.ownerId === userId)
  const hasPurchased = Boolean(
    userId &&
      (await CommunityPurchase.exists({ materialId: row._id, buyerId: userId })),
  )
  // 비공개 전환은 검색 노출만 중단합니다. 이미 구매한 사용자는 구매한 자료를 계속 열람할 수 있습니다.
  if (!item.isPublic && !isOwner && !hasPurchased) return null
  const hasAccess = isOwner || hasPurchased || item.pricePoints === 0
  return {
    ...item,
    hasPurchased,
    hasAccess,
    isOwner,
    // 구매 전에는 서버 응답 자체에 전체 요약을 포함하지 않습니다.
    summary: hasAccess
      ? item.summary
      : createPaidPreview(item.summary, PAID_MATERIAL_PREVIEW_LENGTH),
  }
}

export async function getMyCommunityMaterials(ownerId: string) {
  await connectMongoDB()
  const rows = await CommunityMaterial.find({ ownerId })
    .sort({ updatedAt: -1 })
    .lean()
  return Promise.all(
    rows.map(async (row) => {
      const item = serializeMaterial(row as unknown as CommunityMaterialDocument)
      const pendingSuggestions = await CommunitySuggestion.countDocuments({
        materialId: row._id,
        status: 'pending',
      })
      return { ...item, pendingSuggestions }
    }),
  )
}

export async function getCommunitySuggestions(materialId: string, currentUserId?: string | null) {
  if (!Types.ObjectId.isValid(materialId)) return []
  await connectMongoDB()
  const rows = await CommunitySuggestion.find({ materialId: new Types.ObjectId(materialId) })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean()
  return rows.map((row) => ({
    id: String(row._id),
    authorId: String(row.authorId),
    authorName: String(row.authorName),
    content: String(row.content),
    status: row.status,
    rewardPoints: Number(row.rewardPoints ?? 0),
    createdAt: new Date(row.createdAt).toISOString(),
    isMine: Boolean(currentUserId && String(row.authorId) === currentUserId),
  }))
}

export async function createCommunityMaterial(input: {
  ownerId: string
  ownerName: string
  title: string
  category: string
  tags: string[]
  summary: string
  pricePoints: number
}) {
  await connectMongoDB()
  const doc = await CommunityMaterial.create({
    ownerId: input.ownerId,
    ownerName: input.ownerName.trim().slice(0, 40),
    title: input.title.trim(),
    category: input.category.trim() || '미분류',
    tags: [...new Set(input.tags.map((tag) => tag.trim()).filter(Boolean))].slice(0, 8),
    summary: input.summary.trim(),
    pricePoints: input.pricePoints,
    isPublic: true,
  })
  return serializeMaterial(doc)
}

export async function createCorrectionSuggestion(input: {
  materialId: string
  authorId: string
  authorName: string
  content: string
}) {
  if (!Types.ObjectId.isValid(input.materialId)) throw new Error('자료를 찾을 수 없습니다.')
  await connectMongoDB()
  const material = await CommunityMaterial.findById(input.materialId).select('ownerId isPublic pricePoints').lean()
  if (!material) throw new Error('자료를 찾을 수 없습니다.')
  if (String(material.ownerId) === input.authorId) throw new Error('본인 자료에는 수정 의견을 등록할 수 없습니다.')
  const purchase = Number(material.pricePoints ?? 0) > 0
    ? await CommunityPurchase.exists({ materialId: material._id, buyerId: input.authorId })
    : null
  if (!material.isPublic && !purchase) throw new Error('공개된 자료가 아닙니다.')
  if (Number(material.pricePoints ?? 0) > 0 && !purchase) {
    throw new Error('전체 자료를 구매한 뒤 수정 의견을 등록할 수 있습니다.')
  }
  const pending = await CommunitySuggestion.exists({
    materialId: new Types.ObjectId(input.materialId),
    authorId: input.authorId,
    status: 'pending',
  })
  if (pending) throw new Error('이미 검토 대기 중인 수정 의견이 있습니다.')
  const doc = await CommunitySuggestion.create({
    materialId: new Types.ObjectId(input.materialId),
    authorId: input.authorId,
    authorName: input.authorName.trim().slice(0, 40),
    content: input.content.trim(),
    status: 'pending',
  })
  return {
    id: String(doc._id),
    authorId: doc.authorId,
    authorName: doc.authorName,
    content: doc.content,
    status: doc.status,
    rewardPoints: 0,
    createdAt: new Date(doc.createdAt).toISOString(),
    isMine: true,
  }
}

export async function setMaterialVisibility(materialId: string, ownerId: string, isPublic: boolean) {
  if (!Types.ObjectId.isValid(materialId)) return false
  await connectMongoDB()
  const result = await CommunityMaterial.updateOne(
    { _id: materialId, ownerId },
    { $set: { isPublic } },
  )
  return result.modifiedCount > 0 || result.matchedCount > 0
}
