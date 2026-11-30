M2-W v8.5→v8.6 자기 업데이트로 모니터링 스레드 소실·recovery 60min skip으로 미수거 · M3-Z 동일(Z는 업데이트 전 완료 but v8.5 재시작 中 감지 실패) · M1-AC/AD 겹침(v8.6이 AC 실행 중 AD 투입 → ctrl-u+/exit으로 AC 강제 종료) · 수거 2건(W·Z) · Kyu 손작업 필요

## 각 태스크 원인

| ID | claim | report | 원인 |
|----|-------|--------|------|
| M2-1130-W | started(stuck) | ✅ 로컬 12:27Z · relay 수거완료 | v8.5 자기업데이트 시 모니터링 스레드 사망. v8.6 recovery는 60min 미달로 skip |
| M3-1130-Z | started(stuck) | ✅ 로컬 12:10Z · relay 수거완료 | 동일. Z는 업데이트(12:27Z) 전 12:10Z에 완료됐으나 v8.5 재시작(12:08Z·12:27Z) 사이에 감지 실패 |
| M1-1130-AC | started(stuck) | ❌ 없음 | v8.6이 12:30Z AD 투입 시 AC 세션에 ctrl-u+/exit 전송 → 11분 만에 강제 종료. 리포트 미생성 |
| M1-1130-AD | started(stuck) | ✅ relay 기존(12:46Z push) | 리포트 push 직후 cwd 미정의 ReferenceError로 runner crash → done claim 미발행 |
| M2-1130-X | blocked(kyu) | ❌ | W가 M2 pane 점유 중 → 2회 retry 소진 → blocked. M2 pane 현재 `quote>` 모드 고착 |

## (a) v8.5→v8.6 자기업데이트가 claim 추적 소실 원인인가

**YES.** 타임라인:
- 12:03Z: v8.5가 M2-W · M3-Z 투입(claim=started)
- 12:19Z: v8.5가 M1-AC 투입
- 12:27Z: v8.5→v8.6 자기업데이트 완료. 진행 중 태스크 모니터링 스레드 전부 사망
- v8.6 recovery 루프는 `elapsedMs < 60min` 조건으로 W·Z·AC 모두 skip → 아무 조치 없음
- W·Z는 pane 세션이 끝난 후 report를 써뒀지만 아무도 수거 안 함

## (b) M1에서 AC 끝나기 전 AD가 같은 창에 입력됐는가

**YES.** 로그 확인:
- M1-1130-AD log: `[pane-state] hub=m1 · initial=claude · tail 영역 claude chrome 토큰 감지`
- → v8.6이 M1 pane에 claude가 실행 중임을 감지했음에도 AD를 위해 `ctrl-u + /exit` 전송
- 이 시점 AC는 12:19Z~12:30Z(11분) 실행 중. 화면에 claude 세션이 살아 있었음

## 수거 결과

| 대상 | 액션 | 커밋 |
|------|------|------|
| m2/M2-1130-W-report.md | relay 복사+push | ea8d1a3af→5ac9e34eb |
| m3/M3-1130-Z-report.md | relay 복사+push | 동일 커밋 |
| m1/M1-1130-AD-report.md | 이미 relay 존재 · 불필요 | — |

## 고쳐야 할 러너 코드

### Bug 1 — `cwd` 미정의 ReferenceError (M1-AD done claim 미발행 직접 원인)
- **파일**: `scripts/hub-runner-v8.6.mjs`
- **줄**: 4276, 4326, 4374
- **내용**: async IIFE 내부에서 `cwd` 변수를 참조하나 해당 클로저에 `cwd` 없음
- **권장 수정**: 세 곳 모두 `cwd` → `cfg.cwd` 로 교체
  ```js
  // 현재 (4276)
  tryAppendKnowledgeMemo({ hub, id: item.id, cwd, queueFile: item.file, logFile });
  // 수정
  tryAppendKnowledgeMemo({ hub, id: item.id, cwd: cfg.cwd, queueFile: item.file, logFile });
  ```

### Bug 2 — recovery 루프가 60min 미만 태스크의 완성 리포트를 수거하지 않음 (W·Z 미수거 근본 원인)
- **파일**: `scripts/hub-runner-v8.6.mjs`
- **줄**: ~3110 (`if (elapsedMs < config.run_timeout_ms) continue;` 직전)
- **내용**: recovery 루프가 타임아웃 전에는 완전히 skip. 리포트가 이미 안정 상태여도 60min 대기
- **권장 수정**: 타임아웃 체크 전에 `isIsolatedReportStable(hub, stuck.id, atMs)` 조회 추가. 안정이면 즉시 수거(=이미 `skip-claude+reportStable` 경로에 있는 로직을 여기서도 호출)

### Bug 3 — 허브에 in-flight started claim이 있는데 신규 태스크 dispatch (AC 소실 원인)
- **파일**: `scripts/hub-runner-v8.6.mjs`
- **줄**: ~4140 (dispatch 루프 내 `busy.has(hub)` 체크 이후)
- **내용**: `busy` 맵은 현재 runner 인스턴스 메모리만 추적. restart 후 이전 인스턴스의 started claim을 `busy` 맵이 모름 → AC 실행 중 AD가 같은 pane에 투입됨
- **권장 수정**: dispatch 직전 `findStartedClaim(hub)` 조회. 결과가 있으면 dispatch 보류(현재 recovery처럼 `elapsedMs >= run_timeout_ms` 체크로 연동)

### Bug 4 — recovery 'recover'(shell pane) 경로에서 relay 리포트 존재 미확인 (M1-AD done claim 위험)
- **파일**: `scripts/hub-runner-v8.6.mjs`
- **줄**: ~3159 (`log(hub, \`복구 · ${stuck.id} started ... · blocked 처리\`)` 직전)
- **내용**: pane=shell인 경우 `hasReport(hub, stuck.id)` 체크 없이 blocked 발행. AD처럼 보고서는 relay에 있는데 claim이 blocked로 찍힐 수 있음
- **권장 수정**: `enqueueClaim(blocked)` 직전에 `if (hasReport(hub, stuck.id)) { enqueueClaim(done); } else { enqueueClaim(blocked); }` 분기

## Kyu 손작업 필요 항목

**[1] 러너 폴더 오염 파일 정리 (최우선 — 현재 러너 전체 blocked)**
- 러너 폴더에 허브가 남긴 untracked 파일로 runner blocked 상태 (12:47Z부터 신규 태스크 처리 중단)
- 위치: `~/projects/curiocity-relay` 에서 아래 실행
  ```
  git clean -fd exp/ m0/evidence m1/evidence r0/evidence status/evidence
  ```

**[2] M1-1130-AD done claim 수동 발행 (13:30Z 전에 처리 — 이후 recovery가 blocked로 덮어씀)**
- AD 리포트는 relay에 있음. claim만 started로 남아 있어 60min 후 blocked로 덮어쓰일 위험
- `~/projects/curiocity-relay` 에서:
  ```
  node scripts/claim.mjs M1-1130-AD done
  git push origin HEAD:main
  ```

**[3] M2 pane `quote>` 모드 해제 (M2-1130-X 재투입 위해 필요)**
- M2 창(cmux surface:5)에서 Ctrl+C 1회 → shell prompt 복귀
- 이후 runner가 unblock되면 M2-1130-X 자동 재투입됨

**[4] M1-1130-AC 재작업 여부 판단**
- AC 세션은 11분 만에 강제 종료됨. 리포트 없음. 재작업 필요 여부는 Kyu 판단
