# 인하부고 1학년 7반 우리반 알리미

## 기능
- 모바일 반응형 시간표 화면 및 주간 조회
- 컴시간 학생용 파서로 1학년 7반 시간표 수집
- 5분 간격 Cloudflare Worker Cron 수집
- 시간표 스냅샷 비교 및 변경 이력 14일 보관
- D1 데이터베이스 기반 마지막 정상 데이터 유지
- 학급 일정, 할 일, 공지/메모, 공부 타이머 및 기록
- Workers AI 기반 학급 데이터 질의 도우미
- 로컬 데이터 백업 및 복원

## Cloudflare 최초 설정
1. D1 데이터베이스를 `inha-class-1-7` 이름으로 생성합니다.
2. D1 UUID를 GitHub Actions secret `D1_DATABASE_ID`에 등록합니다.
3. `CLOUDFLARE_API_TOKEN`과 `CLOUDFLARE_ACCOUNT_ID`를 Repository secrets에 등록합니다.
4. Cloudflare 계정에서 Workers AI를 활성화하고, Pages 프로젝트에 AI binding이 적용되는지 배포 후 확인합니다.
5. GitHub Actions에서 Deploy timetable app and collector workflow를 실행합니다.

## API
- `GET /api/timetable?week=1|2`: 이번 주/다음 주 시간표
- `GET /api/history?limit=100`: 변경 기록
- `GET /api/health`: D1 상태
- `POST /api/ai`: 저장된 학급 데이터 기반 생성형 AI 답변

## 운영 및 보안
- 수동 수집용 공개 POST endpoint는 제거했습니다. 수집은 5분 Cron에서만 실행합니다.
- Worker의 `/health`는 읽기 전용 상태 확인만 제공합니다.
- API 토큰과 D1 UUID는 GitHub Secrets로만 관리합니다.
- 컴시간 파서는 비공식 연동이므로 원본 서비스 변경에 따라 수정이 필요할 수 있습니다.
- 14일 지난 변경 이력은 자동 정리됩니다.
- 로컬 메모·할 일·개인 일정은 브라우저 저장소에 저장되며, 서버 계정 간 동기화는 별도 구현이 필요합니다.
