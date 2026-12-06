# 커뮤니티 담당 기능 인수인계

## 구현 화면

- `/community`: 공개 자료 목록, 제목·과목·태그·요약 키워드 검색, 태그 필터, 페이지 이동
- `/community/publish`: 제목·과목·태그·요약·포인트 가격을 입력해 공개 자료 등록
- `/community/[id]`: 자료 미리보기, 구매 후 전체 요약 열람, 수정 의견 작성 및 채택
- `/community/mine`: 내가 공개한 자료, 구매/검증 수, 대기 중 수정 의견 수, 공개/비공개 전환
- `/dashboard`: 최근 저장 자료 및 공개 자료 인기 태그

## API

- `GET/POST /api/community/materials`
- `POST /api/community/materials/:id/purchase`
- `PATCH /api/community/materials/:id/visibility`
- `GET/POST /api/community/materials/:id/suggestions`
- `POST /api/community/suggestions/:suggestionId/accept`

## 포인트 공통 함수

파일: `features/points/server/points.ts`

- `getPointBalance(userId)`: 잔액 조회
- `changePoints({ userId, amount, type, description, referenceId }, session?)`: 적립/차감
- `getPointHistory(userId, limit?)`: 최근 거래 내역 조회

`amount`는 적립이면 양수, 차감이면 음수입니다. 구매 및 수정 의견 채택은 MongoDB 트랜잭션 안에서 포인트 잔액과 거래 내역을 함께 저장합니다. 팀원 3은 출석 보상·프리미엄 결제에도 이 함수를 사용해야 잔액 데이터가 분리되지 않습니다.

거래 유형: `attendance`, `material_purchase`, `correction_reward`, `premium`, `refund`, `admin`

## 검수 후 보완한 사항

- 유료 자료에 별도의 최소 글자 수 제한을 두지 않습니다. 무료·유료 자료 모두 요약은 20자 이상이면 등록할 수 있으며, 유료 자료는 구매 전 목록/상세 화면에서 요약의 최대 40%까지만 미리보기로 전달합니다(화면별 최대 길이 적용). 따라서 짧은 자료도 일부 미리보기를 보여주면서 전체 내용은 노출하지 않습니다.
- 구매 시 포인트 차감, 구매 기록, 구매 수 증가를 하나의 MongoDB 트랜잭션으로 묶었습니다.
- 수정 의견 채택 시 채택 상태, 제안자 포인트 지급, 자료 검증 수 증가를 하나의 트랜잭션으로 묶었습니다.
- 자료를 비공개로 전환해도 이미 구매한 사용자는 구매 자료를 계속 볼 수 있게 했습니다. 신규 구매는 비공개 자료에 대해 막습니다.
- 유료 자료의 수정 의견은 자료 작성자 또는 구매자만 확인할 수 있고, 구매자만 의견을 등록할 수 있게 했습니다.

## 검증 상태와 주의사항

- `tsc --noEmit` 정적 타입 검사는 사용 가능한 TypeScript 5.8.3으로 통과했습니다.
- 전체 `next build`는 실행 환경에 Linux용 Next SWC 바이너리가 없고 npm 레지스트리 DNS 연결도 실패해 끝까지 실행하지 못했습니다. 따라서 빌드 성공을 확정한 것은 아닙니다.
- 실제 MongoDB 연결을 이용한 구매/포인트/채택 통합 테스트는 수행하지 않았습니다. 구매와 채택의 원자성을 위해 MongoDB Atlas처럼 replica set을 지원하는 연결이 필요합니다.
- 공개 등록은 현재 기존 자료실의 요약을 복사해 입력하는 방식입니다. 기존 `Lecture` 모델에는 사용자 소유자 ID가 없으므로 자료실에서 자동으로 가져오는 기능은 안전하게 연결하지 않았습니다.
- 팀원 1의 `CommentSection`은 `/api/comments`와 `/api/reports`를 호출하지만, 전달받은 ZIP에는 해당 API route 파일이 없습니다. 댓글/신고 기능은 팀원 1 코드와 API를 병합한 뒤 별도 확인해야 합니다.
- 현재 구매 기능은 구매자 포인트를 차감하고 구매 권한을 부여합니다. 판매자에게 판매 포인트를 적립하는 정책은 요구사항에 명시되지 않아 구현하지 않았습니다. 판매자 보상을 원한다면 팀에서 포인트 분배 규칙을 먼저 합의해야 합니다.

## MongoDB 컬렉션

- `community_materials`: 공개 자료, 태그, 가격, 구매 수, 검증 수
- `community_purchases`: 사용자별 자료 구매 기록
- `community_suggestions`: 수정 의견과 채택 상태
- `point_accounts`: 사용자별 포인트 잔액
- `point_transactions`: 포인트 적립/차감 내역

수정 의견 채택 보상은 `CORRECTION_REWARD_POINTS`에서 관리하며 현재 20P입니다.
