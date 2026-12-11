M1-1211-E · iMac→Air 감시 OK(코드·Air 실측, iMac 실기 미검증) · Air→iMac 감시 OK(코드·실측, launchd 설치 미검증) · 시험 이슈 생성·중복·자동 close 3/3 · PR #233

# M1-1211-E — Air·iMac 서로 감시 · 30분 조용하면 GitHub 이슈 경보

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/233 (브랜치 M1-1211-E · 커밋 2 · 머지 안 함)

## 한 일
- `scripts/peer-watch.mjs` (신규 · 공용 판정): `--target air` = runner-status 최신 커밋 시각 · `--target imac` = main `chore(ci-box): heartbeat` 최신 커밋 시각 (둘 다 `gh api`). 상태 = 열린 alert 이슈(본문 표식). 오래됨+이슈없음→생성 · 오래됨+있음→hold(중복 금지) · 최신+있음→코멘트 1줄+close · 라벨 없으면 생성. 상태 변화 때만 `status/alerts/peer-watch.jsonl` 1줄(--sync 면 main commit·push, 최대 3회). `PEER_WATCH_TEST=1`(임계 1분·[시험]·별도 표식·push 안 함) · `PEER_WATCH_THRESHOLD_MIN`. `--selftest`.
- `scripts/ci-box/health.sh` (+18줄): push 후 `peer_watch_air` — relay clone 의 main 최신 peer-watch.mjs 실행 · node 없거나 실패해도 heartbeat 영향 없음.
- `scripts/launchd/com.curiocity.peer-watch.plist` + `scripts/peer-watch-install.sh`: Air 별도 launchd(5분) · 전용 clone `~/.peer-watch-relay` · 러너 본체 무수정.
- `docs/hub-runner.md`: 「감시·경보」 절.

## 기술 선택 (권장안)
1. 시각은 gh api 직접 조회 — 로컬 clone 상태 무관.
2. 경보 상태 = 열린 이슈 자체(로컬 상태 없음) + 생성 직후 list 지연 보완용 번호 메모(`~/.peer-watch/`) → `gh issue view` 재확인.
3. Air 는 러너와 독립 launchd → 러너가 죽어도 감시 지속 · 매 tick main 최신 스크립트.

## 실행 로그 (Air · 요약)
```
selftest OK 9/9 · selftest-sync OK 3/3 (로컬 bare repo 로 --sync commit/push)
① 생성:  #228(imac) · #229(air) alert → 각각 recover 코멘트+close
② 중복:  1차 — 생성 직후 즉시 재실행에서 #230·#231 중복 발생 (gh issue list 지연) → 번호 메모+issue view 로 수정
         재시험 — #232 alert 후 즉시 3회 + 15초 간격 → hold 22회 · 열린 시험 이슈 [232] 1건
③ close: #232 recover 코멘트+CLOSED · 남은 #230 도 다음 recover 에서 자동 close
폰 시험 절차 리허설: THRESHOLD_MIN=0 → #234 생성 → 재실행 hold → THRESHOLD_MIN=60 → close
시험 이슈 #228 #229 #230 #231 #232 #234 전부 CLOSED (#233 = PR)
health.sh peer_watch_air 단독 실행: action=ok · plist 명령 시뮬(임시 clone): action=ok
```
미검증: 실제 iMac 에서 health.sh 경유 실행(iMac node 유무 포함) · Air launchd 설치 후 실동작 · 운영 --sync 의 실제 main push. (지시대로 SSH 직접 설치 안 함 · Air 로컬 launchd 도 설치 안 함 → PR 본문에 Kyu MBP 명령 4줄)

## Kyu 실기 (PR 본문에 상세)
- 머지 후 MBP: iMac health.sh 최신화+node 확인 1줄 · 로그 확인 1줄 · Air 설치 1줄 · 상태 1줄.
- 폰: GitHub 앱 Push notifications(Participating·Watching) · 리포 Watch All Activity · 이슈가 Kyu 계정(gh 인증)으로 생성되므로 "Include your own updates" 켜야 알림 옴 — 꺼져 있으면 경보가 폰에 안 뜰 수 있음(가장 큰 위험).

## 이연 순증감: +2 / −0
- +1 두 기기 동시 다운·둘 다 인터넷 끊김은 못 잡음 → 제3 감시자(GitHub Actions cron 등) 필요.
- +1 경보 이슈가 Kyu 본인 계정으로 생성 → 자기 활동 알림 제외 시 폰 알림 누락 가능. 봇 토큰/별도 계정으로 바꾸면 해소.
