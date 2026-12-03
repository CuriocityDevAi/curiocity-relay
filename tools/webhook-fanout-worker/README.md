# xendit-webhook-fanout-worker

Xendit 결제 알림을 **Railway 운영 서버**와 **설계심(sim) 서버** 두 곳에 동시에 전달하는 Cloudflare Worker.

## 동작 방식

```
Xendit → Worker → PRIMARY_URL (Railway)   응답을 Xendit에 그대로 반환
                ↘ SIM_FANOUT_TARGET_URL   비동기(waitUntil) · 실패해도 ① 에 영향 없음
```

- Worker 는 토큰을 검증하거나 수정하지 않는다. 검증은 각 서버가 담당.
- `SIM_FANOUT_TARGET_URL` 이 비어 있으면 복사를 보내지 않는다(운영 안전).

## 환경 변수

| 변수 | 필수 | 설명 |
|------|------|------|
| `PRIMARY_URL` | ✅ | Railway 운영 서버 주소. 예: `https://api.meros.id/hooks/payment/xendit` |
| `SIM_FANOUT_TARGET_URL` | - | 설계심 서버 주소. 비워두면 복사 안 함. |

## 배포

### 필요한 Cloudflare 권한
Cloudflare 대시보드 → 계정 설정 → API 토큰에서 토큰 생성 시 아래 권한이 필요합니다.

- **Account · Workers Scripts · Edit**
- **Account · Workers Routes · Edit** (커스텀 도메인 라우팅 시)
- **Zone · Workers Routes · Edit** (특정 도메인에 연결 시)

### 배포 명령

```bash
cd tools/webhook-fanout-worker
npm install
# 환경 변수 설정 (Secret 으로)
wrangler secret put PRIMARY_URL
wrangler secret put SIM_FANOUT_TARGET_URL   # 필요할 때만
# 배포
wrangler deploy
```

배포 후 출력되는 Worker 주소(예: `https://xendit-webhook-fanout.<계정>.workers.dev`)를 메모한다.

## Xendit 대시보드에서 콜백 URL 변경 절차

1. [Xendit 대시보드](https://dashboard.xendit.co) 로그인
2. **Settings → Developers → Webhooks** 메뉴 클릭
3. **Payment Requests** 섹션의 **Webhook URL** 을 Worker 주소로 교체  
   예: `https://xendit-webhook-fanout.<계정>.workers.dev`
4. **Test & Save** 클릭 → 테스트 알림이 Worker를 거쳐 Railway 서버로 도달하는지 확인

## 되돌리기 절차

Xendit 콜백 URL 을 원래 Railway 주소(`https://api.meros.id/hooks/payment/xendit`)로 되돌리면 Worker 를 완전히 우회합니다. Worker 는 그대로 두어도 되고, 필요하면 삭제합니다.

```bash
wrangler delete   # Worker 삭제 (선택)
```

## 테스트

```bash
npm install
npm test
```
