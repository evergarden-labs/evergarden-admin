# EverGarden 관리자 웹

EverGarden 운영자가 회원 · 신고 · 콘텐츠를 관리하는 웹 페이지예요.
백엔드 관리자 API(`/admin/**`, 사용자 스토리 ADMIN-01~16)를 화면으로 옮긴 것이에요.

- Vite + React + TypeScript, 화면 이동은 React Router
- 색 · 글꼴은 앱과 같아요 (`evergarden-frontend/evergarden/DesignSystem`)

## 로컬에서 띄우기

로컬 백엔드(`localhost:8080`)와 로컬 DB(docker `evergarden-postgres`)가 떠 있어야 해요.

```bash
npm install
./scripts/create-local-admin.sh   # 처음 한 번 — 로컬 관리자 계정을 만들고 .admin-login.local에 적어요
npm run dev                       # http://localhost:5173
```

다른 서버에 붙으려면 `EG_API_TARGET=https://evergarden-api.space npm run dev`.

## API에 붙는 방법 (CORS 없이)

웹은 모든 요청을 **같은 주소의 `/api/*`**로 보내요. 앞의 `/api`를 떼고 백엔드로 넘기는 건

- 개발: Vite 프록시 (`vite.config.ts`)
- 운영: Caddy (`handle_path /api/*` → 백엔드)

그래서 백엔드에 CORS 설정이 필요 없어요.

## 로그인

- 관리자 계정은 소셜이 아니라 아이디 · 비밀번호예요 (`admins` 테이블, 가입 API 없음).
- 재발급 토큰이 없어서(ADR-063) 액세스 토큰이 끝나면 다시 로그인해요.
- 토큰은 `sessionStorage`에 둬요. 새로고침해도 남고, 브라우저 탭을 닫으면 지워져요.
- 운영 관리자 계정은 백엔드에서 `./gradlew generateAdminHash --args="아이디 비밀번호 이름"`으로 SQL을 만들어 운영 DB에 직접 넣어요.

## 운영 배포

`https://admin.evergarden-api.space` — 백엔드와 같은 EC2에서, 백엔드의 Caddy가 함께 내보내요.

```
admin.<도메인>
 ├─ /api/*  → /api를 떼고 백엔드(app-blue 또는 app-green)로
 └─ 그 밖   → ~/evergarden-backend/admin-web/ 의 정적 파일 (없는 주소는 index.html)
```

- **main에 머지하면 자동으로 올라가요** (`.github/workflows/deploy.yml`).
  공용 러너가 lint · 빌드하고, EC2 안의 self-hosted 러너가 `admin-web/` 안의 파일만 바꿔요.
  Caddy를 다시 띄울 필요는 없어요.
- PR에서는 lint · 빌드만 확인해요.
- 손으로 다시 올리려면 Actions에서 **CI · Deploy → Run workflow**.

### 처음 한 번 준비할 것

1. **DNS**: `admin` 레코드를 `evergarden-api.space`와 같은 서버로. 인증서는 Caddy가 첫 요청 때 받아요.
2. **백엔드를 먼저 배포**: Caddy에 `admin.` 사이트와 `admin-web/` 마운트가 들어간 버전이어야 해요.
   그 전에 이 리포를 배포하면 deploy job이 "admin-web 이 없어요"로 멈춰요.
3. **러너**: EC2의 self-hosted 러너를 이 리포에서도 쓸 수 있어야 해요.
   러너가 백엔드 리포에만 등록돼 있다면 organization 러너로 옮기거나, 이 리포용 러너를 하나 더 등록해요
   (GitHub → Settings → Actions → Runners).
4. **운영 관리자 계정**: 아래 '로그인'의 `generateAdminHash`로 만든 SQL을 운영 DB에 넣어요.

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` | 타입 확인 + `dist/`로 빌드 |
| `npm run lint` | oxlint |
| `npm run preview` | 빌드 결과 미리 보기 |
