R0-1219-DI · relay #405 APPROVE · blocker 0 nit 2 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head b81467eb2405dc7ac4a43305fb1ef4a1f2e65aae

**쉬운 말 결론**
1. 정말 되나: 됩니다. 앱 주소를 직접 열면 눌러도 사진을 찍지 않고, 설계심 안에서는 앱이 반응한 뒤에 찍습니다. 다만 빨라진 정도(ms)는 다시 재지 않았고, 아이폰과 진짜 Wing 화면에서도 확인하지 않았습니다.
2. 전과 똑같은가 / 안전한가: 말풍선(Shift+클릭) 사진과 누름 기록은 그대로 되고, 압축된 코드와 꾸밈도 깨지지 않습니다.
3. 머지해도 되나: 됩니다. 상시 설계심에는 머지 뒤 다음에 켤 때 반영됩니다.

**Kyu 확인 항목**: 설계심 — 머지하고 다시 켠 뒤, 폰에서 Wing 주소를 직접 열어 메뉴 · 상품 · 담기를 눌러 보고 얼어붙지 않는지.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/405#pullrequestreview-6436080923 (리포 · 번호 확인함)
- 같은 계정이라 승인 단추가 막혀 COMMENT 리뷰로 올렸습니다. 본문 첫 줄은 `판정: APPROVE` 입니다.
- 처음 본 head 는 `7152fae736ef5715a4b43bf45977cbb4f801a7e8` 입니다. 보는 중에 `b81467eb` 가 올라와 다시 봤습니다. 바뀐 것은 시험 파일 2개뿐이고 기능 코드는 같습니다.

## nit (고칠 줄은 리뷰에 적음)
1. `bridge.js` `pumpPhotos`: 사진 한 장이 끝나지 않으면 화면을 새로 열 때까지 뒤의 누름 사진이 모두 멈춥니다. 말풍선 사진은 영향이 없습니다. 코드로 읽은 것이고 재현하지 않았습니다.
2. `shell/app.js:386`: 앞 사진이 늦게 오면 다음 카드에 잠깐 붙을 수 있습니다. 전부터 있던 것이고, 코드로 읽은 것입니다.

## 범용 5항
| 항 | 결과 |
|---|---|
| 1 intake app 필드 | 해당 없음(intake 를 건드리지 않음) |
| 2 레인 수 무관 | 해당 없음(새 화면 없음 · 새 셸 시험은 레인 셋) |
| 3 whereOf 레인 3개 | 해당 없음(건드리지 않음) |
| 4 단계 사진 레인 무관 | 통과(새 이름에 iframe · pos · cd 없음) |
| 5 앱 이름 · 경로 금지 | 통과(charter 합계 36 · 갈라진 자리의 main 도 36) |

## 돌린 것
| 명령 | head | 종료 | 결과 |
|---|---|---|---|
| `playwright test -c sim/core/bridge/__tests__/bridge.playwright.config.mjs bridge-photo` | b81467eb | 0 | 5 통과 |
| 같은 설정 `bridge-shell`(진짜 셸 · 시험용 앱 · 레인 셋 · 빈 포트) | b81467eb | 0 | 3 통과 |
| 같은 설정 `bridge-photo -g "자리는 바로" --repeat-each=6` | b81467eb | 0 | 6 통과 |
| 따로 만든 시험: 브라우저 → 프록시 → 앞단 → gzip / br 서버 | 둘 다 | 0 | 2 통과 |
| `node --test sim/core/front/__tests__/front.test.mjs` | 둘 다 | 0 | 24 통과 |
| `bash scripts/sim-charter-check.sh --mode report` | 둘 다 | 0 | 합계 36 |
| `cd sim && npm run test:unit` | 7152fae7 | 0 | 849 통과 · 실패 0 |
| `playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs --project=chromium` | 7152fae7 | 0 | 24 통과 |
| 따로 만든 시험: 미룬 사진 2장이 기다리는 중에 말풍선 사진 요청 | 7152fae7 | 0 | 1 통과 |
| `bridge-photo` 전체 2번 | 7152fae7 | 1 | 두 번 다 4 통과 · 1 실패 |

- 마지막 줄의 실패는 시험이 메시지 도착을 기다리지 않아서였습니다. 기다리게 바꾼 사본은 9번 중 9번 통과했고, 새 head 에 같은 고침이 들어 있습니다.
- 같은 시험을 8번 되풀이한 판은 6 통과 · 2 실패였습니다. 하나는 위와 같은 까닭이고, 하나는 빌려 쓰던 `node_modules` 가 도중에 지워진 탓입니다. 그 뒤로는 제 사본을 썼습니다.
- 새 head CI: charter · toy/replay · sim-unit · dup-gate · result 초록. sim-e2e 는 건너뜀.
- 따로 만든 시험 2벌은 PR 에 넣지 않았고, 작업 폴더와 함께 지웠습니다.

## 미검증
- 진짜 Wing 화면 · 아이폰 Safari · PR 의 전/후 ms 표 · `meros-pos-cd` sim-e2e
- 새 head 에서 단위 전체와 lane-host 는 직접 다시 돌리지 않았습니다(단위는 CI 초록).

## 그 밖
- 이번 리뷰의 시험에서 진짜 AI · 결제 · 메시지 호출 0. 상시 설계심 · 실채널 · PR 가지는 건드리지 않았습니다.
- 이연 순증감: +2 (새로 미룬 것 nit 2 − 끝낸 미룬 것 0)

processes: []
