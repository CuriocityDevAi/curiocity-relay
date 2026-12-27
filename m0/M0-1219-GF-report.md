M0-1219-GF · storeport #897 · 2a4c7845 · Kyu 가 칠 줄 10개

**쉬운 말 결론**
1. 맥북에서 원격으로 들어와 아래 열 줄을 차례대로 치면 연습이 끝납니다. 열쇠를 물을 때 말고는 그대로 복사해 붙이면 됩니다.
2. 이 맥의 단축 명령은 옛것(12-13)이라 `ds chat on` 이 안 먹습니다. 그래서 2번 줄을 꼭 먼저 칩니다.
3. 가짜 Chatwoot 으로는 시험 31개가 모두 통과했습니다. 진짜 원격 접속, 시험 가게 켜기, 진짜 Chatwoot 은 해 보지 않았습니다.

## Kyu 가 칠 줄

먼저 Chatwoot 에서 연습 상담함과 봇을 만들고, 열쇠가 보이는 화면을 열어 둡니다(storeport `docs/careagent/chatwoot-rehearsal.md` 의 1절 · 2절). 그다음 한 줄씩, 정상 화면을 보고 다음 줄로 갑니다.

**1. 들어가기** · 정상: 줄 앞의 이름이 Air 로 바뀐다 · 미검증
```bash
ssh air
```
**2. 단축 명령 새로 깔기** · 정상: `설치 끝.` 과 명령 목록, 그 안에 `ds app on` · 미검증(바꾸지 않는 미리 보기만 통과)
```bash
curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s air && exec zsh
```
**3. 시험 가게 켜기** · 정상: `떴음 · 주소` (몇 분) · 미검증
```bash
ds chat on
```
**4. 연습 폴더 받기(처음 한 번만)** · 정상: 오류 없이 끝난다(10초쯤)
```bash
git clone https://github.com/CuriocityDevAi/storeport.git ~/storeport-practice
```
**5. 폴더로 가기** · 정상: 아무 말이 없다
```bash
cd ~/storeport-practice
```
**6. 부품 받기** · 정상: 끝 줄이 `Done in …`
```bash
pnpm install --frozen-lockfile --filter "@storeport/careagent-brain..."
```
**7. 적기** · 정상: 일곱 칸을 묻고 끝 줄이 `다음에 칠 명령: … 켜기` · 진짜 Chatwoot 은 미검증
```bash
node scripts/phone-test.mjs 적기
```
**8. 켜기** · 정상: `초록: 켜졌다` · 진짜 Chatwoot 은 미검증
```bash
node scripts/phone-test.mjs 켜기
```
**9. 연습** · 정상: `연습 초록: 진짜 Chatwoot 까지 맞다` (1분쯤) · 진짜 Chatwoot 은 미검증
```bash
node scripts/phone-test.mjs 연습
```
**10. 끄기** · 정상: `초록: 꺼졌다` · 진짜 Chatwoot 은 미검증
```bash
node scripts/phone-test.mjs 끄기
```

- `ssh air` 가 안 되면 쓸 긴 주소는 storeport 문서 맨 앞에 있습니다.
- 3번이 `지금 … 켜져 있어요` 라 하면 화면에 나온 끄는 줄을 치고 다시 합니다.
- 두 번째부터는 4번 대신 `git -C ~/storeport-practice pull --ff-only` 를 칩니다.

## 먼저 알아야 할 것
- 4번은 main 을 받습니다. #897 이 묶음을 거쳐 main 에 들어가기 전에도 연습은 되지만, 이번에 고친 다섯 가지는 아직 없습니다.
- #897 은 base 가 main 이 아니라서 CI 가 저절로 돌지 않습니다(걸린 검사 0개).

## 한 것
- 리뷰 nit 1~5 를 모두 고쳤습니다. 1번은 기다림을 150 에서 500ms 로 늘렸습니다.
- 하나 더: 원격으로 들어왔으면 파일을 여는 줄을 `open -e` 대신 `nano` 로 보여 줍니다. `open` 은 앞에 없는 Air 화면에 열립니다.
- 폴더: 최신이면서 부품이 깔린 곳은 작업용 폴더뿐이라 새로 받는 줄을 적었습니다.
- 선택지: 새로 받기 · 워크트리 추가 · 기존 `~/projects/storeport`. 새로 받기로 했습니다. 워크트리는 자동 치우기 대상이 될 수 있고, 기존 폴더는 옛 main 이며 부품이 없습니다.

## 내기 전에 깨뜨려 본 것
- 폴더를 받다가 남의 작업 폴더를 덮어씀: 안 덮어씀. 같은 자리에 두 번 받으니 `already exists` 로 멈췄습니다(종료 128). `~/storeport-practice` 는 지금 없는 이름입니다.
- 원격에서 node 를 못 찾음: 들어간 창에서는 찾습니다. `ssh air '명령'` 처럼 한 줄로 부르면 `node` · `pnpm` 을 못 찾아, 문서에 들어간 창 안에서 치라고 적었습니다. 원격과 같은 짧은 PATH 로 흉내 낸 결과이고 진짜 ssh 는 미검증입니다(열쇠가 없어 거절됨).
- 찾아서 고친 것: 처음 적은 6번 줄은 부품 하나(`zod`)를 빠뜨렸습니다. 지금 줄은 새로 받은 폴더에서 타입 검사 오류 0 까지 봤습니다.

## 실측
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test scripts/phone-test.test.mjs` | 0 | 31 통과 · 0 실패 · 건너뜀 0 · 160초 |
| 새 시험 3개를 고치기 전 코드에 | 1 | 3개 모두 빨강 |
| careagent-brain `tsc --noEmit` | 0 | 오류 없음 |
| `scripts/naming-check.sh` | 0 | PASS |
| 새로 받기 · 부품 받기(임시 폴더) | 0 · 0 | 8초 · 2초 |

- 같은 시험을 실수로 겹쳐 돌려 포트가 부딪친 실행이 한 번 있었습니다(31개 실패). 위 결과는 그 뒤 하나만 돌린 것입니다.
- lint: 이 패키지에는 lint 명령이 없고, 커밋 훅의 prettier 는 통과했습니다. `check:pr` 는 지시대로 돌리지 않았습니다.
- 단축 명령 설치 · 시험 가게 켜기 0. 진짜 AI · WhatsApp · 결제 호출 0. 남은 프로세스 0. 원격 커밋 = 내 HEAD 확인.

## 다음 일감으로
- 연습 10번도 답을 못 읽었을 때 `답이 왔다` 고 까닭을 틀리게 말합니다. 빨강인 것은 맞습니다.
- 폰 시험 문서(`whatsapp-test.md` C)의 명령 줄에 `#` 설명이 붙어 있어, 그대로 붙이면 `쓰는 법` 만 나옵니다. 연습 문서에서는 뺐습니다.

이연 순증감: 새로 미룬 것 2 − 끝낸 것 5 = **−3**
