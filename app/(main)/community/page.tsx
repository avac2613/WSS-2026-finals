import type { Metadata } from 'next'
import Link from 'next/link'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import EmptyState from '@/components/ui/EmptyState/EmptyState'
import Pagination from '@/components/ui/Pagination/Pagination'
import SearchBar from '@/components/ui/SearchBar/SearchBar'
import Tag from '@/components/ui/Tag/Tag'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import { getPublicCommunityTags, listPublicMaterials } from '@/features/community/server/community'
import styles from './page.module.css'

export const metadata: Metadata = { title: '커뮤니티' }
export const dynamic = 'force-dynamic'

type Props = {
  searchParams: Promise<{ q?: string; tag?: string; page?: string }>
}

export default async function CommunityPage({ searchParams }: Props) {
  const params = await searchParams
  const q = (params.q ?? '').trim()
  const tag = (params.tag ?? '').trim()
  const page = Math.max(1, Number(params.page ?? 1) || 1)
  let result = { materials: [] as Awaited<ReturnType<typeof listPublicMaterials>>['materials'], page: 1, total: 0, totalPages: 1 }
  let tags: string[] = []
  let loadError = false

  try {
    ;[result, tags] = await Promise.all([
      listPublicMaterials({ q, tag, page }),
      getPublicCommunityTags(),
    ])
  } catch (error) {
    console.error('[community page]', error)
    loadError = true
  }

  const makeHref = (next: { q?: string; tag?: string; page?: number }) => {
    const query = new URLSearchParams()
    if (next.q) query.set('q', next.q)
    if (next.tag) query.set('tag', next.tag)
    if (next.page && next.page > 1) query.set('page', String(next.page))
    const suffix = query.toString()
    return `/community${suffix ? `?${suffix}` : ''}`
  }

  return (
    <PageContainer
      title="커뮤니티"
      description="다른 학생들이 공개한 요약 자료를 검색하고, 자료를 검토해 학습에 활용하세요."
      actions={
        <>
          <LinkButton href="/community/mine" variant="secondary">내 공유 자료</LinkButton>
          <LinkButton href="/community/publish">자료 공개하기</LinkButton>
        </>
      }
    >
      <SearchBar
        action="/community"
        defaultValue={q}
        placeholder="자료 제목, 과목, 키워드 검색"
        size="lg"
      />

      <Card className={styles.filter}>
        <div className={styles.filterHeading}>
          <strong>주제 태그</strong>
          {tag && <Link href={makeHref({ q })} className={styles.reset}>필터 초기화</Link>}
        </div>
        <div className={styles.tags}>
          <Tag href={makeHref({ q })} active={!tag}>전체</Tag>
          {tags.map((item) => (
            <Tag key={item} href={makeHref({ q, tag: item })} active={tag === item}>{item}</Tag>
          ))}
          {tags.length === 0 && <span className={styles.muted}>아직 등록된 주제 태그가 없습니다.</span>}
        </div>
      </Card>

      {loadError ? (
        <Card><EmptyState title="공개 자료를 불러오지 못했습니다" description="MongoDB 연결 설정을 확인한 뒤 다시 시도해 주세요." /></Card>
      ) : result.materials.length === 0 ? (
        <Card><EmptyState title="검색 결과가 없습니다" description="검색어 또는 태그를 바꾸거나, 첫 번째 자료를 공개해 보세요." action={<LinkButton href="/community/publish">자료 공개하기</LinkButton>} /></Card>
      ) : (
        <>
          <div className={styles.resultLine}>
            <span>{tag ? `#${tag}` : '전체 공개 자료'}</span>
            <span>총 {result.total.toLocaleString('ko-KR')}개</span>
          </div>
          <div className={styles.grid}>
            {result.materials.map((material) => (
              <Card
                key={material.id}
                title={material.title}
                description={`${material.category} · ${material.ownerName} · ${new Date(material.createdAt).toLocaleDateString('ko-KR')}`}
                interactive
                className={styles.materialCard}
              >
                <p className={styles.summary}>{material.summary}</p>
                <div className={styles.tags}>
                  {material.tags.map((item) => <Tag key={item} href={makeHref({ q, tag: item })}>{item}</Tag>)}
                </div>
                <div className={styles.meta}>
                  <strong>{material.pricePoints === 0 ? '무료' : `${material.pricePoints.toLocaleString('ko-KR')} P`}</strong>
                  <span>구매 {material.purchaseCount} · 검증 {material.verificationCount}</span>
                </div>
                <Link className={styles.detailLink} href={`/community/${material.id}`}>자료 자세히 보기 →</Link>
              </Card>
            ))}
          </div>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            getHref={(nextPage) => makeHref({ q, tag, page: nextPage })}
          />
        </>
      )}
    </PageContainer>
  )
}
