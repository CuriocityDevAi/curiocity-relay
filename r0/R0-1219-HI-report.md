R0-1219-HI · relay #429 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 4f5964bbc7152b4c111166b5384c9a71162e7f55
R0-1219-HI · storeport #822 CHANGES · 고칠 것 1(push 만 남음) nit 2 · 본 원격 head 63bf00ea70efe295adb6c92647d4e4f30750d85f

🔴 **막힌 것과 풀 사람**: #822 의 고침 커밋 `bc11394b` 이 M1 작업 폴더(`storeport-wts/M1-1219-FK`)에만 있고 원격에 없다. **M1-1219-FK 가 그 커밋을 push** 하면 풀린다. 리뷰는 PR 가지에 push 하지 않으므로 내가 올리지 않았다.

## 쉬운 말 결론
1. **정말 되나**: 고친 판(`bc11394b`)으로는 폰 크기 화면에서 대화 → 링크 → 결제 완료까지 된다(주문 1 · 결제 1). 지금 GitHub 에 올라간 판은 [돈 들어온 것처럼] 단추가 결제를 못 한다.
2. **전과 같은가 · 안전한가**: `ds wing` · `ds care` · `ds on` 을 켜는 코드는 안 바뀌었다. 겹쳐 켜면 거절하고, 끄면 남는 것이 없다. 돈 단추는 시험 밖에서 안 열린다.
3. **머지해도 되나**: relay #429 는 된다. storeport #822 는 `bc11394b` 이 올라온 뒤에 된다. **Kyu 안내도 그 뒤에** 한다. 그 전에 켜면 단추가 "아직 기다리는 QR 이 없어요" 만 되풀이한다.

## Kyu 확인 항목
- 설계심: `ds chat on` → `손님 폰` 주소를 폰에서 열기. (#822 새 커밋이 올라온 뒤) [PAY WITH QRIS] 를 누른 뒤 QR 이 안 보이면 화면을 위로 올린다.

## 리뷰 주소 (리포와 번호 두 번 확인함)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/429#pullrequestreview-6510167328
- https://github.com/CuriocityDevAi/storeport/pull/822#pullrequestreview-6510167435
- 같은 계정이라 COMMENT 리뷰이고, 본문 첫 줄에 판정을 적었다.
- 일감에는 가지 이름이 `M1-1219-FM` 인데 실제는 `M1-1219-FK` 다. head 는 일감과 같았다.

## #822 를 CHANGES 로 둔 까닭
주문 서버는 손님 쪽 답에서 결제 번호를 뺀다. 원격 판은 그 번호를 찾으므로 늘 못 찾는다. 같은 QR 에 두 판을 차례로 불러 봤다: `63bf00ea → no_qr` · `bc11394b → paid`. 일감이 정한 blocker 세 가지에는 안 들지만, PR 의 목적이 안 되므로 CHANGES 로 했다. 원격 head 가 `bc11394b` 이면 다시 볼 것 없이 APPROVE 다.

## 실제로 한 것
| 명령 · 확인 | 결과 |
|---|---|
| `sim-up.mjs chat on` (복사본 · 포트 8683~8692 · 채널 off · `bc11394b`) | 종료 0 · 1분 |
| 폰 폭 390 걷기 (`walk.mjs`) | 종료 0 · 17초 · 주문 1 · 결제 1 · 가로 넘침 0 · 화면 속 127.0.0.1 0 |
| 막힌 바깥 연결 기록 | 없음(0) |
| 켜진 채 `wing on` | 종료 5 로 거절 |
| `chat off` | 종료 0 · 남은 프로세스 0 · 포트 0 |
| 돈 단추 문단속 다섯을 하나씩 뺌 (`mut.py`) | 다섯 번 모두 시험 1개 빨강 |
| storeport `customer-phone` · 두뇌 타입 검사 | 10/10 · 종료 0 |
| relay 관련 시험 | 87 + 12 + 15 + 24 + 13 + 6 + 10 + 9 = 176 통과 · 실패 0 (`declared` · `lane-sha` · `run` · `app-key` · `sim-up` · `ds-units` · `ds-app-tg` 포함) |
| 헌장 검사 | 36 = 바탕 커밋 36 |

- 걷기는 세 번 만에 끝까지 갔다. 앞의 두 번은 내 스크립트 탓이다(마감된 날짜를 고름 · 앞 대화의 단추와 겹침).
- 사진 8장 · 스크립트: `/Users/kyu.lee/.hub-runner/r0-evidence/R0-1219-HI/`

## 범용 5항
1. intake app 필드: 통과(새 intake 코드 없음 · 앱 id 는 설정에서 온다)
2. 레인 수 · 3. whereOf · 4. 단계 사진: 해당 없음(손대지 않음)
5. 앱 이름 · 경로 금지: 통과(헌장 합계 안 늘어남)

## nit
- relay: 거절 문구가 `ds talk-to-order off` 라고 함(문서는 `ds chat off` · 둘 다 됨) / 옛 판도 "파일 있음" 만으로 통과 / `ds.md` 에 "QR 이 안 보이면 위로" 한 마디
- storeport: 결제 단추를 누른 뒤 QR 이 화면 위쪽에 있어 안 보임(Wing 의 기존 동작) / 앞서 뜬 "기다리는 QR 이 없어요" 가 링크를 받은 뒤에도 남음

## 미검증
진짜 폰 · 진짜 Tailscale 주소 · https · `ds wing` 과 `ds care` 를 실제로 켜 보기(코드와 시험으로만 봄) · `chat-to-order.sh` 전체 · #822 의 CI(붙은 검사가 없음)

## 이연 순증감
+1 (새로 미룬 것 1: Wing 에서 QR 이 뜰 때 맨 위로 올리기 · 끝낸 것 0)
