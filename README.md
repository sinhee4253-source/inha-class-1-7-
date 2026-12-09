# 인하부고 1학년 7반 우리반 알리미

## 구성
- Cloudflare Pages: 모바일 시간표 화면 및 Pages Functions API
- Cloudflare D1: 시간표 스냅샷, 변경 이력, 수집 실행 기록
- Cloudflare Worker Cron: 5분마다 이번 주/다음 주 컴시간 데이터 수집
- Comcigan parser: 학교 검색 및 1학년 7반 시간표 조회

## 최초 1회 Cloudflare 설정
1. Cloudflare 대시보드에서 D1 데이터베이스를 만들고 이름을 `inha-class-1-7`로 지정합니다.
2. 데이터베이스 UUID를 복사합니다.
3. GitHub 저장소 Settings → Secrets and variables → Actions에서 아래 Repository secrets 3개를 등록합니다.
   - `CLOUDFLARE_API_TOKEN`: Pages 편집, Workers 편집, D1 편집 권한이 있는 API Token
   - `CLOUDFLARE_ACCOUNT_ID`: Cloudflare Account ID
   - `D1_DATABASE_ID`: 위에서 만든 D1 데이터베이스 UUID
4. Actions → Deploy timetable app and collector → Run workflow를 실행합니다.

이후 main 브랜치의 관련 파일이 변경되면 자동 배포됩니다.

## API
- `GET /api/timetable?week=1`: 이번 주 시간표
- `GET /api/timetable?week=2`: 다음 주 시간표
- `GET /api/history?limit=100`: 변경 이력
- `GET /api/health`: 데이터베이스 및 최근 수집 상태
- Worker `POST /run`: 수동 수집 실행 (Worker URL 직접 호출 시)

## 주의
- 컴시간은 비공식 파서로 접근합니다. 원본 사이트 변경이나 일시적 차단 시 수집이 실패할 수 있습니다.
- 실패 시 기존 정상 스냅샷은 유지하고 오류 실행 기록을 남깁니다.
- 브라우저가 닫혀 있어도 Worker Cron은 서버에서 실행됩니다.
- D1 UUID와 Cloudflare 인증 토큰은 저장소에 커밋하지 않습니다.
