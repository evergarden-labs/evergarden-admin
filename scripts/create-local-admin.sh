#!/usr/bin/env bash
#
# 로컬 개발용 관리자 계정 만들기 (로컬 docker DB 'evergarden-postgres' 전용)
#
#   ./scripts/create-local-admin.sh            # 아이디 localadmin, 비밀번호는 무작위
#   ./scripts/create-local-admin.sh myid 이름   # 아이디 · 이름 지정
#
# 만든 아이디 · 비밀번호는 .admin-login.local 에 적어요 (*.local은 git에 안 올라가요).
# 같은 아이디가 이미 있으면 비밀번호만 새로 바꿔요.
#
# ⚠️ 운영 계정은 이걸로 만들지 않아요 — 백엔드에서
#    ./gradlew generateAdminHash --args="아이디 비밀번호 이름" 으로 SQL을 만들어 운영 DB에 직접 넣어요.
#
set -euo pipefail

LOGIN_ID="${1:-localadmin}"
NAME="${2:-로컬 관리자}"
CONTAINER="evergarden-postgres"
OUT="$(cd "$(dirname "$0")/.." && pwd)/.admin-login.local"

PASSWORD="$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)"
# BCrypt($2y$) — 백엔드 BCryptPasswordEncoder가 그대로 검증해요
HASH="$(htpasswd -bnBC 10 "" "$PASSWORD" | tr -d ':\n')"

docker exec -i "$CONTAINER" psql -U evergarden -d evergarden -v ON_ERROR_STOP=1 -q \
  -v login_id="$LOGIN_ID" -v hash="$HASH" -v name="$NAME" <<'SQL'
INSERT INTO admins (login_id, password_hash, name)
VALUES (:'login_id', :'hash', :'name')
ON CONFLICT (login_id) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = now();
SQL

umask 077
cat > "$OUT" <<EOF
# 로컬 개발용 관리자 계정 (scripts/create-local-admin.sh가 만듦 · git에 안 올라가요)
loginId=$LOGIN_ID
password=$PASSWORD
EOF

echo "관리자 계정 '$LOGIN_ID'을(를) 로컬 DB에 만들었어요. 비밀번호는 $OUT 에 있어요."
