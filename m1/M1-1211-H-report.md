M1-1211-H · 텔레그램 경보 · 테스트 12/12 · PR #237

## 결과
- PR #237 (https://github.com/CuriocityDevAi/curiocity-relay/pull/237) 을 텔레그램 방식으로 갱신 · 제목·본문 교체 · 커밋 93549865b · 머지 안 함
- ntfy 코드·토픽 파일 읽기 제거 · 테스트 파일 `peer-watch-ntfy` → `peer-watch-telegram`
- **실제 텔레그램 발송은 미검증** (가짜 gh · fetch 가로채기로만 확인). getUpdates·sendMessage 실응답, 폰 수신, Air·iMac 실행 모두 Kyu 확인 필요
- iMac·Air SSH 안 함 · 실행 중 러너·감시 안 건드림

## 알아둘 것
- `--telegram-setup` 은 봇에게 온 **가장 최근 1:1 메시지**의 chat id 를 저장 (그룹은 제외). 다른 사람이 봇에게 말을 걸었다면 그쪽이 잡힐 수 있으니 `--test-push` 수신으로 확인
- chat id 가 이미 있으면 setup 은 getUpdates 를 호출하지 않고 끝남 (다시 찾으려면 `TELEGRAM_CHAT_ID` 줄 삭제)
- 두 번째 기기는 텔레그램이 메시지를 보관하는 동안(약 24시간) 같은 메시지로 setup 가능. "다시 실행" 안내가 나오면 새 메시지를 보내면 됨
- 발송 실패 시 재발송 없음 (다음 tick 은 hold)
- setup 은 Channels 켜기 전에 기기당 1회만 (문서에 기록)
- worktree 는 `curiocity-relay-wts/M1-1211-H` (로컬 브랜치 M1-1211-H → 원격 M1-1211-G 로 push). 기존 M1-1211-G worktree 는 안 건드려 한 커밋 뒤처져 있음

## Kyu 손 단계 (PR 머지 후 · 약 5분 뒤)
1. BotFather `/newbot` (한 번만)
2. Air·iMac 각각 토큰 파일 생성:
   `bash -c 'umask 077; mkdir -p ~/.peer-watch; read -rsp "token: " T; echo; printf "TELEGRAM_BOT_TOKEN=%s\n" "$T" > ~/.peer-watch/telegram.env; chmod 600 ~/.peer-watch/telegram.env'`
3. 폰에서 봇에게 아무 메시지
4. 실행:
   - Air (`~/.peer-watch-relay`): `node ~/.peer-watch-relay/scripts/peer-watch.mjs --telegram-setup` → `... --test-push`
   - iMac (`~/.ci-box-relay` · node = nvm): `node ~/.ci-box-relay/scripts/peer-watch.mjs --telegram-setup` → `... --test-push`

## 테스트 로그 (node v26.15.0)
```
$ node --test scripts/__tests__/peer-watch-telegram.test.mjs
✔ 설정 없음 · 토큰만 · chat id 만 → 미발송 · 이슈 경보는 그대로
✔ alert → sendMessage 1건 · 대상 · WIB · 이슈 링크 · 타임아웃
✔ recover → [복구] 1건 · 따옴표 값도 읽음
✔ hold · ok · dry-run → 미발송
✔ PEER_WATCH_TEST=1 → 앞에 [시험]
✔ 발송 실패(예외·HTTP 401) → exit 0 · 로그 1줄 · 토큰 미노출
✔ --telegram-setup → 최근 1:1 chat id 기록(600) · 값 미출력
✔ --telegram-setup: 메시지 없음 → 안내 · 파일 그대로
✔ --telegram-setup: 이미 설정됨 · 토큰 없음 → getUpdates 호출 안 함
✔ --telegram-setup: API 실패 → exit 1 · 토큰 미노출
✔ --test-push → 1건 발송 후 종료 · 설정 없으면 exit 1
✔ install --status: 설정됨/토큰만/없음 · 값 미출력
ℹ tests 12 · pass 12 · fail 0

$ node scripts/peer-watch.mjs --selftest
selftest OK 9/9
selftest-sync OK 3/3

$ node --test scripts/__tests__/ci-box-find-node.test.mjs
ℹ tests 6 · pass 6 · fail 0

$ bash -n scripts/peer-watch-install.sh
ok
```

## 이연 순증감
0 — 새로 미룬 것 없음. ntfy 의 "실발송 확인(Air·iMac)" 항목이 텔레그램 확인 항목으로 바뀜. "발송 실패 재발송 없음"은 기존 그대로. Channels 연결은 이 일감 범위 밖의 예정 작업.
