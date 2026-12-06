import Link from 'next/link'
import { LinkButton } from '@/components/ui/Button/Button'
import Header from '@/components/layout/header/Header'
import styles from './page.module.css'

const FEATURES = [
  {
    tone: 'primary',
    title: 'AI 요약·태그',
    description: 'PDF를 올리면 핵심 요약과 주제 태그를 자동으로 만들어요.',
    href: '/ai',
  },
  {
    tone: 'primary',
    title: '문제 만들기',
    description: '객관식·OX·빈칸·서술형 등 6가지 유형으로 풀고 채점받아요.',
    href: '/quiz',
  },
  {
    tone: 'primary',
    title: '커뮤니티 자료실',
    description: '자료를 공개하거나 다른 사람이 올린 자료를 포인트로 구매해요.',
    href: '/community',
  },
  {
    tone: 'primary',
    title: '수정 의견·채택',
    description: '자료의 오류를 제안하고, 채택되면 보상 포인트를 받아요.',
    href: '/community',
  },
  {
    tone: 'point',
    title: '출석·포인트',
    description: '매일 출석체크로 포인트를 모으고 자료 구매에 사용해요.',
    href: '/points',
  },
  {
    tone: 'premium',
    title: '프리미엄',
    description: '출석 포인트 2배 등 혜택을 받고, 결제할 때 포인트도 쓸 수 있어요.',
    href: '/premium',
  },
] as const

export default function HomePage() {
  return (
    <>
      <Header />
      <main className={styles.main}>
        <section className={styles.hero}>
          <span className={styles.eyebrow}>StudyNote</span>
          <h1 className={styles.title}>
            요약하고, 풀어 보고,
            <br />
            함께 고쳐 나가는 학습 노트
          </h1>
          <p className={styles.lead}>
            강의 자료를 올리면 AI가 요약과 문제를 만들어 주고, 커뮤니티에서
            자료를 나누며 포인트로 보상받을 수 있어요.
          </p>
          <div className={styles.actions}>
            <LinkButton href="/ai" size="lg">
              PDF 요약 시작하기
            </LinkButton>
            <LinkButton href="/community" size="lg" variant="secondary">
              커뮤니티 둘러보기
            </LinkButton>
          </div>
        </section>

        <section aria-labelledby="features-title" className={styles.features}>
          <h2 id="features-title" className={styles.sectionTitle}>
            StudyNote로 할 수 있는 것
          </h2>
          <ul className={styles.grid}>
            {FEATURES.map((feature) => (
              <li key={feature.title}>
                <Link
                  href={feature.href}
                  className={`${styles.feature} ${styles[feature.tone]}`}
                >
                  <span className={styles.dot} aria-hidden />
                  <strong className={styles.featureTitle}>{feature.title}</strong>
                  <span className={styles.featureText}>
                    {feature.description}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}
