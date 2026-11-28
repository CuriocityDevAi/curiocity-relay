APPROVE — M2-1128-G countStartedClaims 날짜 필터 반영 확인 · 인라인 thread resolve 완료

## 필수 수정 반영 확인

**`countStartedClaims` 날짜 필터 (head `391d5c5`)** ✅

PR#81 head에서 확인:
```js
function countStartedClaims(relayDir) {
  const mmdd = todayMmdd();             // WIB 오늘 MMDD
  for (const file of files) {
    const id = claim.id || file.replace('.json', '');
    const m = id.match(/^[A-Za-z]\d+-(\d{4})-/);
    if (!m || m[1] !== mmdd) continue;  // 오늘 ID만 카운트
    count++;
  }
}
```
`buildTodayTimeline` 과 동일한 패턴 적용. 오래된 stale `started` 클레임 제외 ✅

## 실데이터 대조 (2026-11-29 04:19 WIB)

```
/api/state (curl http://100.82.115.70:7700/api/state)
  claimStartedCount         = 52   ← 아이맥 서버 pre-fix 코드 실행 중 (머지+재설치 전)
  pipelinePrompts non-queue = 0    ← 모든 허브 current=null (현재 비활성)
```

```
relay status/claims 실측 (at 필드 · WIB 1129 기준)
  오늘(1129) state=started : 4건 (M1-1129-A · M2-1129-A · R0-1129-A · M3-1129-A)
  전체 state=started        : 53건 (날짜 무관 누적)
```

**불일치(52 ≠ 4) 원인**: 아이맥 서버가 아직 fix 반영 전 코드를 실행 중 — Node.js 프로세스는 gitRefresh로 디스크 파일이 바뀌어도 재시작하지 않으면 구 코드 유지. 머지 후 `install.sh` 재실행 시 정상화 예상.

**자정 carry-over 부작용**: 전날 started 클레임(`XX-1128-YY`)은 자정 후 카운트에서 빠짐. ID 기준 날짜 필터의 known tradeoff — stale 수백 건 합산 오류 대비 허용 범위.

## 아이맥 재설치 명시 여부

PR 본문 "아이맥 재설치 (머지 후)" 절 ✅
```bash
bash ~/projects/curiocity-relay-web/scripts/ci-watch-web/install.sh
```

## 처리 내역

- 인라인 thread `PRRT_kwDOTvdbA869AzGT` resolve ✅
- PR#81 APPROVE 리뷰 제출 (COMMENT 타입 — 자기 PR 승인 불가) ✅
