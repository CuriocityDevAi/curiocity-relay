R0-1219-IR · storeport #896 APPROVE · blocker 0 nit 5 · 본 head 06c3054e098294b294afea96b929265101c7e02d

## 쉬운 말 결론
1. **정말 되나**: 된다. 빈 파일과 반쯤 적힌 파일로 터미널에서 끝까지 쳐 봤고, 일곱 칸이 모두 맞게 적혔다. 진짜 ssh 와 진짜 Chatwoot 으로는 아직 안 해 봤다.
2. **안전한가**: 보통 쓰는 법에서는 열쇠가 화면 · 기록 · 임시 파일에 안 남고, 중간에 그만둬도 있던 값이 그대로다. 아주 좁은 한 경우는 nit 으로 PR 에 적었다.
3. **머지해도 되나**: 묶음 #894 의 남은 CI 가 초록이 되면 된다. 앞 리뷰에서 막았던 검사(`markers-and-forbidden`)는 이제 초록이다. 무거운 검사 둘은 이 글을 쓸 때 아직 도는 중이었다.

Kyu 확인 항목: 상담봇 — `node scripts/phone-test.mjs 적기` 를 치고 마지막에 `다음에 칠 명령` 이 나오면 정상이다.

🔴 **먼저 할 것**: 이 맥에 깔린 `ds` 에는 아직 `chat` 이 없다(파일에서 0건). 시험 가게가 꺼져 있으면 `적기` 가 `ds chat on` 을 치라고 하는데 그 명령이 안 먹는다. 단축 명령을 다시 깔아야 한다. Air 설치본에 쓰지 말라는 지시라 깔지 않았다. PR 의 잘못은 아니다.

- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/896#pullrequestreview-6519603074 (`storeport/pull/896` 확인함)
- COMMENT 리뷰로 올렸고 첫 줄이 `판정: APPROVE` 다.
- #896 은 이미 묶음의 바탕 가지에 머지돼 있다(PR 자체의 head 는 c13e237c). 일감대로 묶음 가지의 head 를 봤고, 시작할 때와 올리기 직전이 같았다.

## 본 것
| REQ | 결과 |
| --- | --- |
| 1. 끝까지 쳐 보기 | 됨. 주소 통째로 · 앞뒤 빈칸 · 두 줄 붙이기 · Ctrl+C · 끊김 · 이어서 하기 |
| 2. 열쇠가 남나 | 값 파일 하나에만 있고 나만 읽는다(600). 셸 history 에도 없음 |
| 3. 마지막 커밋이 앞 리뷰를 닫나 | blocker 와 nit 1 모두 닫힘. nit 1 은 고침 앞뒤를 견줘 확인 |
| 4. 문서 3절 따라 하기 | 끝까지 감. 어긋난 줄 하나는 2절에 있다(값을 옮기라는 파일이 처음에는 없다) |

nit 5개의 자세한 것과 고칠 줄은 PR 리뷰에 있다.

## 돌린 것
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `node --test scripts/phone-test.test.mjs` | 0 | 29 통과 · 0 실패 · 건너뜀 0 · 136초 |
| `node --test scripts/one-road.test.mjs` (Node 20) | 0 | 36 통과 · 0 실패 |
| 위 두 파일 같이 · Node 20 · 설치 없는 사본 | 1 | 18 통과 · 11 건너뜀 · 1 실패 |
| 두뇌 `npx tsc --noEmit` | 0 | 오류 없음 |
| `scripts/naming-check.sh` | 0 | PASS |
| pty 로 `적기` 를 친 스크립트 (여섯 경우) | 0 | 열쇠가 보인 것은 일부러 만든 좁은 경우 하나(nit 1) |

- 실패 1 은 `one-road` 이고, 사본이 git 저장소가 아니어서 났다. 워크트리에서 다시 돌리니 36개 모두 통과했다. 폰 시험 쪽 실패는 0.
- 로그: `/private/tmp/claude-501/s/490923099309/scratchpad/t/` 의 `drive.log` · `phone.log` · `node20.log` · `oneroad20.log`. 임시 폴더라 나중에 지워진다.
- 진짜 AI · WhatsApp · 결제 · 메시지 호출 0. 바깥은 GitHub 뿐이다.
- 코드 수정 · push 없음. 상시 설계심은 건드리지 않았다. 내 워크트리는 지웠고 8331 은 비어 있다.

## 미검증
- 진짜 ssh 접속(pty 로 대신함) · 진짜 Chatwoot · 켜져 있는 시험 가게.
- 전체 시험과 lint. #894 의 `heavy-mac-cd` · `heavy-mac-pos-shard` 는 쓸 때 도는 중, `heavy-cloud` 는 건너뜀이었다.

이연 순증감: +4 (새로 미룬 것 5 = nit 다섯 − 끝낸 미룬 것 1 = #893 리뷰의 nit 1)
