# 설계심 고정 공개 주소 설정 (cloudflared named tunnel) — Kyu 절차서

**M2-1203-J · W-6 · 최초 작성 2026-12-03**

이 문서는 Kyu 가 처음 설정할 때를 기준으로 한 단계씩 적었다.
한 번 완료하면 이후는 `bash scripts/sim-tunnel.sh` 한 명령으로 끝난다.

---

## 1. 왜 필요한가

설계심(Kyu Mac) 에서 storeport 를 띄워도 Xendit 웹훅이 Railway 에만 간다.
Cloudflare 무료 named tunnel(cloudflared) 로 `sim-hook.meros.id` 를 설계심 포트 8093 에
연결하면 Worker fanout 이 Railway 와 설계심 양쪽으로 같은 웹훅을 전달할 수 있다.

**한 번 설정 → 이후 Kyu 손작업 0.**

---

## 2. 사전 확인

| 항목 | 확인 방법 |
|------|-----------|
| Cloudflare 계정 (`l.youngkyu`) 에 `meros.id` 도메인이 등록됨 | Cloudflare 대시보드 → Websites 목록 |
| Mac 에 Homebrew 있음 | `brew --version` |

---

## 3. 초기 설정 (최초 1회)

### 3-1. cloudflared 설치

```sh
brew install cloudflared
cloudflared --version   # 출력 예: cloudflared version 2024.x.x
```

### 3-2. Cloudflare 로그인

```sh
cloudflared tunnel login
```

- 브라우저가 자동으로 열린다.
- **`l.youngkyu` 계정**으로 로그인.
- 도메인 목록에서 **`meros.id`** 를 선택 → "Authorize".
- 터미널에 `You have successfully logged in.` 이 뜨면 완료.
- 인증서 파일이 `~/.cloudflared/cert.pem` 에 저장된다.

### 3-3. named tunnel 생성

```sh
cloudflared tunnel create sim-hook
```

출력 예:
```
Tunnel credentials written to /Users/kyu.lee/.cloudflared/<UUID>.json
Created tunnel sim-hook with id <UUID>
```

> UUID 는 자동 생성 — 따로 적어둘 필요 없다.

### 3-4. DNS CNAME 등록

```sh
cloudflared tunnel route dns sim-hook sim-hook.meros.id
```

- Cloudflare 가 `sim-hook.meros.id` → `<UUID>.cfargotunnel.com` CNAME 을 자동 추가한다.
- 완료 메시지: `Added CNAME sim-hook.meros.id which will route to this tunnel tunnelUUID.cfargotunnel.com`

> DNS 전파에 최대 1분 걸릴 수 있다. 등록 직후 `nslookup sim-hook.meros.id` 로 CNAME 이 뜨면 완료.

### 3-5. 설정 확인

```sh
cloudflared tunnel list
```

`sim-hook` 터널이 목록에 보이면 초기 설정 완료.

---

## 4. 이후 사용 (매 설계심 세션)

설계심을 띄운 뒤 아래 명령어 하나로 터널을 연다:

```sh
bash scripts/sim-tunnel.sh
```

스크립트가 하는 일:
1. cloudflared 설치 여부 확인
2. `sim-hook` 터널 존재 확인
3. `~/.cloudflared/config.yml` 에 ingress 규칙 작성 (`/hooks/payment/xendit` 만 허용)
4. `~/.hub-runner/sim-boot/p8093-webhook-url.txt` 에 공개 URL 기록
5. 터널 실행 (`Ctrl+C` 로 종료)

---

## 5. 경로 제한

외부에서는 `/hooks/payment/xendit` 경로만 설계심 storeport 에 도달한다.
다른 경로(`/admin`, `/store/orders` 등) 는 cloudflared ingress 규칙에서 `404` 를 반환한다.

ingress 규칙 (`~/.cloudflared/config.yml`):
```yaml
ingress:
  - hostname: sim-hook.meros.id
    path: /hooks/payment/xendit
    service: http://localhost:8093
  - service: http_status:404
```

> 이 제한은 외부 노출 면에서만 적용된다. 설계심 내부에서 `localhost:8093` 직접 접근은 모든 경로가 그대로 열린다.

---

## 6. 설계심 꺼졌을 때 (502) — Railway 영향 없음

설계심(localhost:8093)이 꺼져 있으면 터널은 Cloudflare Worker 쪽에 `502` 를 반환한다.

**Railway 쪽 처리는 영향을 받지 않는다.** Worker fanout 은 fire-and-forget 방식이므로
설계심 쪽 실패는 로그만 남기고 Railway 처리를 그대로 완료한다.

Xendit 은 `2xx` 가 아닌 응답을 받으면 exponential backoff 으로 최대 6회 재전송한다.
설계심 storeport 는 `webhook_completed_at` + CAS claim 멱등 가드가 있으므로
나중에 설계심을 켜고 터널이 열리면 재전송이 도달해 정상 처리된다. 데이터 유실 없음.

---

## 7. 백그라운드 모드 · PID 파일 · 고아 프로세스 방지

### 7-1. 백그라운드 실행

```sh
bash scripts/sim-tunnel.sh --background [--port 8093]
```

- `~/.hub-runner/sim-boot/tunnel.pid` 에 cloudflared PID 를 기록한다.
- **기존 PID 살아 있으면 재사용** (exit 0, 터널 이미 가동 중 메시지만 출력).
- **기존 PID 죽어 있으면** PID 파일을 삭제하고 새로 시작 (고아 PID 파일 자동 정리).

### 7-2. 종료

```sh
bash scripts/sim-tunnel.sh --stop
```

PID 파일을 읽어 프로세스를 종료하고 PID 파일을 삭제한다.
종료 후 고아 프로세스 수를 출력한다 (기대값 0).

### 7-3. 호출 측 `trap` 패턴 (sim-boot 에서 쓰는 방법)

sim-boot-storeport.sh 처럼 설계심을 종료할 때 터널도 함께 꺼지게 하려면:

```sh
# 터널 백그라운드 시작
bash scripts/sim-tunnel.sh --background --port "$PORT"

# EXIT · INT · TERM 신호 수신 시 터널도 함께 종료
trap 'bash scripts/sim-tunnel.sh --stop' EXIT INT TERM
```

> `trap ... EXIT` 는 정상 종료·오류 종료 모두 실행된다.
> `INT`(Ctrl+C) 와 `TERM`(kill) 도 함께 등록해 모든 종료 경로를 커버한다.

### 7-4. 고아 프로세스 확인

터널을 종료한 뒤 아래 명령어로 cloudflared 프로세스가 0개인지 확인한다:

```sh
pgrep -f cloudflared
# 출력 없으면 고아 0 · 출력 있으면 직접 kill
```

강제 정리 (비상용):

```sh
pkill -f "cloudflared tunnel" && echo "정리 완료"
pgrep -f cloudflared   # 재확인: 출력 없어야 함
```

### 7-5. sim-boot 사이드카 방식 (권장)

설계심 세션 시작 시 `scripts/sim-boot.sh` 가 `scripts/sim-tunnel.sh --background` 를
사이드카로 함께 띄우는 방식을 권장한다.

**이유**: launchd plist 로 항상 켜두면 설계심을 쓰지 않는 시간에도 터널이 살아 있어
불필요하게 Cloudflare 연결을 점유한다. sim-boot 와 같이 뜨고 같이 꺼지는 편이 단순하고
고아 프로세스 위험이 없다.

연결 지점은 `~/.hub-runner/sim-boot/p8093-webhook-url.txt` 사이드카 파일이다:

```sh
# scripts/sim-boot-storeport.sh 에서 사용
WEBHOOK_URL_FILE="${HOME}/.hub-runner/sim-boot/p8093-webhook-url.txt"
if [ -f "$WEBHOOK_URL_FILE" ]; then
  SIM_PUBLIC_WEBHOOK_URL="$(cat "$WEBHOOK_URL_FILE")"
  export SIM_PUBLIC_WEBHOOK_URL
  echo "✓ SIM_PUBLIC_WEBHOOK_URL=$SIM_PUBLIC_WEBHOOK_URL"
fi
```

> **고정 도메인 결정 뒤**: `sim-hook.meros.id` 가 확정되면 사이드카 파일 없이
> `SIM_PUBLIC_WEBHOOK_URL=https://sim-hook.meros.id/hooks/payment/xendit` 를 직접
> export 해도 된다. 고정값 쪽이 더 단순하므로 Kyu 확정 시 Q2=A 대로 고정값 적용.

---

## 8. 문제 해결

| 증상 | 원인 | 해결 |
|------|------|------|
| `✗ cloudflared 없음` | 미설치 | `brew install cloudflared` |
| `sim-hook 가 없습니다` | 터널 미생성 | §3-3 ~ §3-4 실행 |
| `Tunnel credentials not found` | `~/.cloudflared/<UUID>.json` 없음 | `cloudflared tunnel create sim-hook` 재실행 (기존 터널과 동일 이름 사용) |
| `502` (설계심 꺼져 있음) | localhost:8093 미응답 | 설계심 storeport 를 먼저 띄우고 터널 실행 — 또는 터널을 먼저 띄워도 됨 (Xendit 재전송이 도달할 때 처리) |
| DNS 미전파 | CNAME 아직 전파 중 | 1분 뒤 `nslookup sim-hook.meros.id` 재확인 |

---

## 9. 연관 문서

- `plans/sim-webhook-20261203.md` §5 W-6 — 이번 라운드 상세 계획
- `ledger/decision-sim-webhook-20261203.md` Q2=A — 고정 주소 1회 설정 결정
- `scripts/sim-boot-storeport.sh` — W-5 뒤 비밀값 로더·URL export 추가 예정
- `docs/sim/dev-db-setup.md` — 설계심 개발 DB 세팅
