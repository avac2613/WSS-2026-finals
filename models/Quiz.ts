import mongoose, { Schema, type Model, type Types } from 'mongoose'
import type { Difficulty, QuestionType } from '@/features/quiz/types'

/* 문제 세트 (만든 사람만 보고 풀 수 있음) */

export interface StoredQuestion {
  type: QuestionType
  question: string
  choices: string[] // multiple·multi_select만 사용, ox는 ['O', 'X']
  correctIndices: number[] // multiple(1개)·multi_select(2개 이상)
  correctBool: boolean | null // ox
  answerText: string // 정답(빈칸·단답) / 모범답안(서술형) / 화면 표시용 정답
  accepted: string[] // 빈칸·단답에서 같이 인정하는 다른 표기
  rubric: string[] // 서술형 채점 기준
  explanation: string
}

export interface QuizAttempt {
  answers: unknown[]
  results: { correct: boolean; score: number; feedback: string }[]
  score: number // 0~100
  correctCount: number
  submittedAt: Date
}

export interface QuizDocument {
  _id: Types.ObjectId
  owner: Types.ObjectId
  title: string
  fileName: string
  auto: boolean
  difficulty: Difficulty
  questions: StoredQuestion[]
  lastAttempt: QuizAttempt | null
  createdAt: Date
  updatedAt: Date
}

const QuestionSchema = new Schema<StoredQuestion>(
  {
    type: {
      type: String,
      required: true,
      enum: ['multiple', 'multi_select', 'ox', 'blank', 'short', 'essay'],
    },
    question: { type: String, required: true, maxlength: 1000 },
    choices: { type: [String], default: [] },
    correctIndices: { type: [Number], default: [] },
    correctBool: { type: Boolean, default: null },
    answerText: { type: String, default: '', maxlength: 2000 },
    accepted: { type: [String], default: [] },
    rubric: { type: [String], default: [] },
    explanation: { type: String, default: '', maxlength: 2000 },
  },
  { _id: false },
)

const AttemptSchema = new Schema<QuizAttempt>(
  {
    answers: { type: [Schema.Types.Mixed], default: [] },
    results: {
      type: [
        {
          _id: false,
          correct: Boolean,
          score: Number,
          feedback: String,
        },
      ],
      default: [],
    },
    score: { type: Number, required: true },
    correctCount: { type: Number, required: true },
    submittedAt: { type: Date, required: true },
  },
  { _id: false },
)

const QuizSchema = new Schema<QuizDocument>(
  {
    owner: { type: Schema.Types.ObjectId, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    fileName: { type: String, default: '', maxlength: 200 },
    auto: { type: Boolean, default: false },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    questions: { type: [QuestionSchema], default: [] },
    lastAttempt: { type: AttemptSchema, default: null },
  },
  { timestamps: true },
)

const Quiz: Model<QuizDocument> =
  (mongoose.models.Quiz as Model<QuizDocument> | undefined) ??
  mongoose.model<QuizDocument>('Quiz', QuizSchema)

export default Quiz
