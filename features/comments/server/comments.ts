import 'server-only'
import { Types } from 'mongoose'
import connectMongoDB from '@/lib/mongodb'
import CommunityMaterial from '@/models/CommunityMaterial'
import CommunityPurchase from '@/models/CommunityPurchase'
import CommunityComment, { type CommunityCommentDocument } from '@/models/CommunityComment'
import CommentReport from '@/models/CommentReport'
import {
  COMMENT_MAX_LENGTH,
  REPORT_REASONS,
  type CommentView,
  type ReportReason,
} from '@/features/comments/lib/types'

export const HIDE_AFTER_REPORTS = 3
const LIST_LIMIT = 100

export class CommentError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

const notFound = () => new CommentError(404, '자료를 찾을 수 없어요.')

export async function canViewMaterial(materialId: string, userId?: string | null) {
  if (!Types.ObjectId.isValid(materialId)) return false
  await connectMongoDB()
  const material = await CommunityMaterial.findById(materialId)
    .select('ownerId isPublic')
    .lean()
  if (!material) return false
  if (material.isPublic) return true
  if (!userId) return false
  if (material.ownerId === userId) return true
  return Boolean(await CommunityPurchase.exists({ materialId: material._id, buyerId: userId }))
}

function toView(doc: Pick<CommunityCommentDocument, '_id' | 'authorId' | 'authorName' | 'content' | 'hidden' | 'createdAt'>, viewerId?: string | null): CommentView {
  return {
    id: String(doc._id),
    authorName: doc.authorName,
    content: doc.hidden ? '' : doc.content,
    createdAt: doc.createdAt.toISOString(),
    isMine: Boolean(viewerId && doc.authorId === viewerId),
    hidden: doc.hidden,
  }
}

export async function listComments(materialId: string, viewerId?: string | null) {
  if (!(await canViewMaterial(materialId, viewerId))) throw notFound()
  const rows = await CommunityComment.find({ materialId })
    .sort({ createdAt: -1 })
    .limit(LIST_LIMIT)
    .select('authorId authorName content hidden createdAt')
    .lean()
  return rows.map((row) => toView(row, viewerId))
}

export function normalizeContent(value: unknown) {
  const content = typeof value === 'string' ? value.trim() : ''
  if (!content) throw new CommentError(400, '내용을 입력해 주세요.')
  if (content.length > COMMENT_MAX_LENGTH) {
    throw new CommentError(400, `댓글은 ${COMMENT_MAX_LENGTH}자까지 쓸 수 있어요.`)
  }
  return content
}

export async function createComment(input: {
  materialId: string
  authorId: string
  authorName: string
  content: string
}) {
  if (!(await canViewMaterial(input.materialId, input.authorId))) throw notFound()
  const doc = await CommunityComment.create({
    materialId: new Types.ObjectId(input.materialId),
    authorId: input.authorId,
    authorName: input.authorName,
    content: input.content,
  })
  return toView(doc.toObject(), input.authorId)
}

export async function deleteComment(commentId: string, userId: string) {
  if (!Types.ObjectId.isValid(commentId)) throw new CommentError(404, '댓글을 찾을 수 없어요.')
  await connectMongoDB()
  const result = await CommunityComment.deleteOne({ _id: commentId, authorId: userId })
  if (result.deletedCount === 0) throw new CommentError(404, '댓글을 찾을 수 없어요.')
  await CommentReport.deleteMany({ commentId })
}

export function isReportReason(value: unknown): value is ReportReason {
  return typeof value === 'string' && Object.hasOwn(REPORT_REASONS, value)
}

export async function reportComment(commentId: string, reporterId: string, reason: ReportReason) {
  if (!Types.ObjectId.isValid(commentId)) throw new CommentError(404, '댓글을 찾을 수 없어요.')
  await connectMongoDB()
  const comment = await CommunityComment.findById(commentId)
    .select('materialId authorId hidden')
    .lean()
  if (!comment || !(await canViewMaterial(String(comment.materialId), reporterId))) {
    throw new CommentError(404, '댓글을 찾을 수 없어요.')
  }
  if (comment.authorId === reporterId) throw new CommentError(400, '내 댓글은 신고할 수 없어요.')
  if (comment.hidden) throw new CommentError(409, '이미 가려진 댓글이에요.')

  try {
    await CommentReport.create({ commentId: comment._id, reporterId, reason })
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      throw new CommentError(409, '이미 신고한 댓글이에요.')
    }
    throw error
  }

  await CommunityComment.updateOne({ _id: comment._id }, { $inc: { reportCount: 1 } })
  await CommunityComment.updateOne(
    { _id: comment._id, reportCount: { $gte: HIDE_AFTER_REPORTS } },
    { $set: { hidden: true } },
  )
}
