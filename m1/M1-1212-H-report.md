M1-1212-H · 메모리 줄·경보 · plan-drift · 모델 기록=정상(v8.11.10 · 불일치는 v8.11.7 시절 · 러너 수정 없음) · 테스트 393/393 · PR #255

## 한 일
- tower v1.52: 머리 아래 `Air 메모리 사용/전체 · 압박 · 스왑 · 오늘 최고 · 설계심·허브별 GB` 한 줄 (노랑 = warn/사용 90%+ · 빨강 = critical/스왑 1GB+). 허브별 값은 Air 에서만.
- 메모리 텔레그램 경보: peer-watch(`--target imac`) 에 추가. warn/critical 10분 지속 → 1건 · 같은 수준 1시간 1번 · 정상 5분 지속 → 회복 1건. 판정 = `scripts/watch/mem-watch.mjs`.
- plan-drift: `scripts/plan-drift.mjs` · `scripts/watch/plan-drift-core.mjs` · launchd 템플릿 `com.curiocity.plan-drift.plist` · `plan-drift-install.sh`(기본은 설치만, `--load` 때만 load). runner-status `plan-drift.json` 기록 · 30분 넘으면 텔레그램 1번 · tower 문제 섹션 `계획 어긋남 N`.
- R0 nit: hubs-tmux spawn env `LANG=en_US.UTF-8` · peer-watch 머리 주석 + docs/tower.md 에 `--target imac` 에서만 도는 이유.
- 모델 기록 진단: v8.11.10 정상. 불일치(queue opus → claim done note·all.json sonnet)는 전부 v8.11.7 시절 — `resolveItemModel` 통합이 v8.11.8 에 있었으나 자체 업데이트가 막혀 오늘 03:39Z 에야 설치. 러너 코드 수정 없음. opus 표본이 v8.11.10 에는 아직 없음 → PR 확인 항목.

## 증거
- 전체 relay 테스트 393/393 · 4판 스냅샷 112/130/160 그대로 · peer-watch selftest 9/9+3/3 · 러너 `--selftest-m1211i-model-pick` OK
- tower 실화면 캡처(Air) · plan-drift dry-run(현재 relay 데이터 → 2건: 보유 1·다음 1) = PR #255 본문에 첨부
- 처음 규칙은 42건 노이즈 → "계획 마지막 수정 뒤 발부된 것만" 으로 좁혀 2건

## PR 확인 항목 (머지 후 · 오케가 Kyu 에게 안내)
1. Air 에서 `bash ~/projects/curiocity-relay/scripts/plan-drift-install.sh --load` (peer-watch clone 이 갱신된 뒤)
2. MBP `tower` 에 메모리 줄 보이는지
3. 메모리 경보 실발송은 미검증(dry-run 만) — Air 15GB+ 10분 시 폰 수신 확인
4. 다음 opus 일감 claim note 가 `model=opus` 인지

## 하지 않은 것 (지시)
launchd load · 텔레그램 실발송 · sim/ 변경 · 러너·tmux 재시작 · 러너 폴더 쓰기 · main push — 없음.

## 이연 순증감
순증 0 · 순감 0. 새로 생긴 후속 = 위 확인 항목 4개(PR 체크리스트로 처리). plan-drift 가 지금 잡은 어긋남 2건(오케 plan 의 보유 "sim 옛 파일 정리"·다음 "방법론 v2.0" 줄)은 오케가 정리할 것.
