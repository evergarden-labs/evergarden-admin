<div align="center">

# 🌱 EverGarden 관리자

**EverGarden 운영자가 회원 · 신고 · 콘텐츠를 돌보는 웹**

<img src="docs/screenshots/dashboard.png" width="820" alt="관리자 대시보드">

<br>

![Vite](https://img.shields.io/badge/Vite-React%20%2B%20TypeScript-646CFF?logo=vite&logoColor=white)
![Router](https://img.shields.io/badge/React%20Router-SPA-CA4245?logo=reactrouter&logoColor=white)
![Deploy](https://img.shields.io/badge/Deploy-EC2%20%2B%20Caddy-1F88E5?logo=caddy&logoColor=white)

[admin.evergarden-api.space](https://admin.evergarden-api.space)

</div>

---

백엔드 관리자 API(`/admin/**`, 사용자 스토리 ADMIN-01~16)를 화면으로 옮긴 웹이에요.
색과 글꼴은 앱([`evergarden-ios/evergarden/DesignSystem`](https://github.com/evergarden-labs/evergarden-ios/tree/main/evergarden/DesignSystem))과 같아서, 앱을 쓰던 느낌 그대로 관리할 수 있어요.

## 목차

- [화면 둘러보기](#-화면-둘러보기)
  - [로그인](#-로그인) · [대시보드](#-대시보드) · [회원](#-회원) · [신고](#-신고)
- [로컬에서 띄우기](#로컬에서-띄우기)
- [API에 붙는 방법](#api에-붙는-방법-cors-없이)
- [로그인 방식](#로그인)
- [운영 배포](#운영-배포)
- [명령](#명령)

---

## 🖥️ 화면 둘러보기

> 아래 화면은 로컬 서버에 예시 회원 · 신고를 넣고 찍었어요. 실제 회원 정보가 아니에요.

### 🔐 로그인

<img src="docs/screenshots/login.png" width="720" alt="로그인">

- 관리자 계정은 소셜 로그인이 아니라 **아이디 · 비밀번호**예요. 가입 화면은 없고, 운영자가 DB에 직접 만들어요.
- 로그인은 브라우저 탭이 열려 있는 동안만 유지돼요. 탭을 닫거나 토큰 시간이 끝나면 다시 로그인해요.

### 📊 대시보드

<img src="docs/screenshots/dashboard.png" width="720" alt="대시보드">

- 들어오자마자 **판정을 기다리는 신고**가 맨 위에 보여요. 가장 오래 기다린 신고가 며칠째인지도 함께 알려 줘요.
- **운영** — 전체 회원 · 오늘 가입 · 제재 중인 회원 · 이번 주 차단 횟수
- **콘텐츠** — 아카이브 · 여행 일정 · 커뮤니티 게시물 수

### 👥 회원

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/users.png" width="400" alt="회원 목록"></td>
    <td align="center"><img src="docs/screenshots/user-detail.png" width="400" alt="회원 상세"></td>
  </tr>
  <tr>
    <td align="center"><b>회원 목록</b></td>
    <td align="center"><b>회원 상세 · 제재 이력</b></td>
  </tr>
</table>

- 닉네임으로 찾고, **정상 · 경고 · 차단 · 탈퇴** 상태로 걸러 봐요.
- 회원을 열면 가입 정보, 게시물 · 댓글 수, 유효 신고 횟수, **제재 이력**(자동인지 관리자가 직접 건 것인지까지)이 한눈에 보여요.
- 오른쪽 위 버튼으로 바로 **경고 · 차단 · 차단 풀기**를 할 수 있어요. 이유를 꼭 남기게 되어 있어서, 나중에 누가 왜 했는지 알 수 있어요.

### 🚨 신고

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/reports.png" width="400" alt="신고 목록"></td>
    <td align="center"><img src="docs/screenshots/report-valid.png" width="400" alt="신고 판정"></td>
  </tr>
  <tr>
    <td align="center"><b>신고 목록</b></td>
    <td align="center"><b>신고 판정</b></td>
  </tr>
</table>

- **미처리 신고가 먼저, 오래된 순서로** 나와요. 미처리 · 유효 · 반려로 걸러 볼 수도 있어요.
- 신고를 열면 사유, 신고자, 신고된 게시물 · 댓글의 실제 내용, 신고된 회원의 지금 상태를 같이 보고 판정해요.
- **유효**로 판정하면 판정 전에 무슨 일이 일어날지 미리 알려 줘요 — 유효 신고가 몇 건이 되는지, 자동 제재(1건이면 경고, 3건이면 차단)가 걸리는지.
- 판정과 **콘텐츠 내리기는 따로**예요. 판정만으로는 글이 내려가지 않고, 내리려면 이유를 적고 따로 내려요.

---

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
