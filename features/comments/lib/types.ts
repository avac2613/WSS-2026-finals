export const COMMENT_MAX_LENGTH = 500

export const REPORT_REASONS = {
  abuse: '욕설·비방',
  spam: '광고·도배',
  misinformation: '잘못된 정보',
  other: '기타',
} as const

export type ReportReason = keyof typeof REPORT_REASONS

export type CommentView = {
  id: string
  authorName: string
  content: string
  createdAt: string
  isMine: boolean
  hidden: boolean
}

export type CommentListResponse = {
  comments: CommentView[]
  canWrite: boolean
}
