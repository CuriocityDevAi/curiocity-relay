M3-1219-AI · relay #382 APPROVE · blocker 0 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head c7e2cb82989a4d98500d5d1bd19224d8f29bc754

**쉬운 말 결론**
1. 정말 된다. 관리 화면에서 하루 수량을 0 으로 바꾸거나 쉬는 날을 넣으면 손님 화면의 날짜가 흐려지고, 되돌리면 다시 고를 수 있다.
2. 전과 똑같다. 손님 화면 · 가짜 은행의 네 걷기 시험이 그대로 초록이다. 관리자 비밀번호는 켤 때마다 새로 만들어지고 저장소 · 로그에 없다.
3. 머지해도 된다. main 과 충돌 0. 다만 Safari 와 진짜 Tailscale 주소로는 열어 보지 못했다.

**Kyu 가 볼 화면**: 픽업 설정 관리 화면(설계심 세 번째 칸).

## 리뷰 주소
https://github.com/CuriocityDevAi/curiocity-relay/pull/382#pullrequestreview-6429316248
올리기 전과 뒤에 리포 이름 · 번호 확인함. 같은 계정이라 APPROVE 가 막혀(422) COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 적었다.

## 실측 (따로 둔 HOME · SIM_CHANNEL=off · 포트 18595)
| 명령 · 확인 | 종료 | 결과 |
| --- | --- | --- |
| `node scripts/sim-up.mjs wing on` | 0 | 87초(처음 보는 코드) · 세 칸 뜸 · 1440×900 가로 넘침 0 |
| `node sim/core/walk/run.mjs sim/apps/wing --url http://127.0.0.1:18595/` | 0 | 5/5 초록 · 단계 39 · 40 · 33 · 21 · 50 |
| `npm run test:unit` (sim) | 0 | 742 통과 · 문제 0 · 바닥 값 742 |
| `bash scripts/sim-charter-check.sh --mode report` | — | TOTAL 36 (그대로) |
| 로컬 https 문 + Chromium 으로 직접 걷기 | — | 로그인 · 쉬는 날 넣기/되돌리기 · 수량 0/900 · 새로고침 됨 · 화면 오류 0 |
| `git merge-tree` (main 70bb6c98c) | 0 | 충돌 0 |
| `node scripts/sim-up.mjs wing off` | 0 | 남은 프로세스 0 · 포트 0 |

- 메모리(서버 RSS 합): 켠 뒤 619MB · 걷기 뒤 1,159MB. 잰 컴퓨터는 16GB.
- `—` 는 종료 코드를 따로 적어 두지 않은 것이다.
- CI: charter · dup-gate · sim-unit · toy/replay · result 통과 · sim-e2e 는 건너뜀.

## 관리자 계정
- 이메일은 지어낸 값으로 저장소에 있고, 비밀번호는 띄울 때마다 새로 만든다.
- 보이는 곳: 켠 사람의 터미널(`wing on` · `wing status`)과 0600 시작 기록. 끄면 기록이 지워진다.
- 켜 둔 채 저장소 · 로그 · 걷기 결과 · 말풍선 기록을 검색해 0건(내가 터미널 출력을 받아 둔 임시 파일 하나는 지움).

## 실기 안내 10절
다섯 줄의 글자(Continue with Email · PIM 3 · Daily quantity per product · Edit · Save · Pickup settings saved · Kuota tanggal ini tidak cukup)가 화면과 맞다. 사진 링크도 모두 있다.

## nit 4 (머지를 막지 않음)
1. 5절이 두 칸 때 글 그대로다. "은행은 오른쪽"은 이제 가운데, "45% 크기"는 1440 폭에서 0.33배다.
2. 쉬는 날 바꾸기가 안내와 걷기 시험에 없다(동작은 한다).
3. 타임라인에 "알 수 없는 화면 (/app/login)" · "(/app/pickup)" 이 새로 보인다.
4. 계정을 만드는 동안 비밀번호가 명령 인자로 넘어가 같은 컴퓨터의 `ps` 에 보일 수 있다. 시험용 값이라 위험은 작다.

## 사진 (`/Users/kyu.lee/.hub-runner/sim-walk/wing/M3-1219-AI/`)
- `1-admin-quantity-0.png` 관리 화면에서 수량 0 저장
- `2-shop-dates-closed.png` 손님 날짜가 모두 흐려짐
- `3-closed-day-three-lanes.png` 세 칸 · 쉬는 날 하루만 "Toko tutup"

## 미검증
- Safari: 시험용 WebKit 이 이 컴퓨터에서 새 창을 열다 죽어 화면까지 못 갔다.
- 진짜 Tailscale https 주소 · 8GB 컴퓨터. 남은 메모리가 2,500MB 보다 적으면 띄우기가 스스로 멈춘다.

코드 수정 0 · PR 가지 push 0.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0)
