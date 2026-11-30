storeport#514 COMMENT(내용상APPROVE·자계정불가) · 테스트 381/381(신규8) · CI 진행(2초록+1진행) · 설계서 보정 칸 2개 · 미정 1

## (1) storeport#514 리뷰

**결론**: LGTM — 머지 가능. 동계정 자기 PR 승인 불가로 COMMENT 제출(내용상 APPROVE).

### 검토 항목

| 항목 | 결과 |
|---|---|
| `isCdSnapshotReleased` released 아닌 상태(in_progress/finished) → main 오전송 | 없음. `in_progress`/`finished` → false, `released` 또는 `cd_released_at` truthy → true |
| 다음 손님 카트 도착 시 새 스냅샷 정상 표시 | `in_progress` + `cd_released_at` 없음 → `isCdSnapshotReleased=false` → 정상 렌더 |
| released + 새 스냅샷 공존 충돌 | pickBestSnapshot rank-1/2 새 스냅샷 우선 반환 · 충돌 없음 |
| customer-display 단위 테스트 | 8케이스 신규 · 381 tests passed |
| TypeScript | tsc --noEmit 에러 없음 |

### CI 상태 (9ad7707)
- rehearsal-dispatch / fork e2e-cd-pos 트리거: ✅
- feature-map-check / check: ✅
- ci: ⏳ 진행 중 → 완료 후 머지 권장

---

## (2) 설계서 보정 (M1-1130-AB · Kyu 17:40 보정)

### 변경 파일
- `specs/flows/pos-cd-sync.yaml`
- `specs/flows/pos-cd-sync.md`
- `specs/screens/pos-payment-flow.md`
- `specs/screens/customer-display.md`

### 보정 칸

| 칸 ID | 변경 내용 |
|---|---|
| `PAY-OCC-EARNED-HIDE-01` | finished 후 30초 가림 → **5초 가림** (Kyu 2026-11-30 17:40 "포인트 적립 화면은 5초만 하자") |
| `PAY-PHONE-ASKAGAIN-RENAME-01` | 미정 → **결정됨** (Skipped Ask again → Ask Phone 통일, Kyu 17:40 "그렇게 Ask Phone 으로 통일하자") |

### 연동 갱신
- `PAY-OCC-EARN-5S-01`: cd_shows/verify 30초 → 5초 참조
- pos-cd-sync.md counts: 결정됨 40→41, 미정 2→1
- pos-cd-sync.md state diagram: `Ask again` → `Ask Phone`
- pos-cd-sync.md 칩 6상태 표: ⑤ Ask again → Ask Phone
- pos-payment-flow.md ⑤ 행: Ask again → Ask Phone
- customer-display.md CD-EARNED: 30초 → 5초

### 커밋
`231d6df` docs(spec): M1-1130-AB — CD earned 5초 가림 보정 + Ask Phone 통일 결정
branch: M1-1130-AB → push 완료

---

남은 미정: 1 (PAY-BUILD-02 · building phase phone entry · Kyu 미결정)
