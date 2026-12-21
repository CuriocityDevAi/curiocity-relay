M0-1219-CB · storeport #713 · head d0b23616 · 세 칸 계산 끝 · 시험 119개 통과 · CI 아직 안 끝남(4개 통과, heavy-mac-cd · heavy-mac-pos 대기 중 · 13:04 WIB)

**쉬운 말 결론**
1. 설정을 넣으면 빠른 봇 → 똑똑한 봇 → 사람 세 칸과 "못 답하면" · "늦으면 N분" 화살표를 돌려주는 계산이 생겼다.
2. 화면은 아직 그대로라 Kyu 눈에 보이는 변화는 없다. 화면은 다음 일감 L6-2 다.
3. 머지 전에 남은 것은 무거운 CI 2개와 R0 리뷰다. CI 는 맥 러너 순서를 기다리는 중이고 실패한 것은 없다.

PR: https://github.com/CuriocityDevAi/storeport/pull/713 (설정 예 → 결과 표는 본문에 있다)

## 한 일
- 새 파일 둘뿐: `apps/careagent-admin/src/pages/flow/steps.ts`(함수 `stepsOf`) · `apps/careagent-admin/tests/flow-steps.test.ts`(13개).
- 화면 파일 · `careagent-brain` · `careagent-contracts` 는 안 건드렸다. 시험만 두뇌 함수를 불러 견준다.
- 멈췄던 M0-1219-CA 의 워크트리에 push 안 된 커밋 `793b6a9e` 가 있었다. 거기서 계산 부분을 가져와 두뇌 코드와 다시 맞춰 보고 다듬었다.

## 내기 전에
- 똑똑한 봇 꺼짐: 해 봄. 똑똑한 봇 칸은 `used: false`, 화살표는 빠른 봇 → 사람 하나, 목록에 없는 질문은 사람 칸.
- 늦으면 시간이 비었을 때: 해 봄. 분을 지어내지 않고 `waits: []` · `unset: true`. 이런 설정은 저장할 때 서버가 거절해 초안에서만 생긴다.
- 일부러 깨뜨린 4가지 모두 시험이 빨강: 꺼진 똑똑한 봇으로 화살표 / 빈 시간을 15분으로 / 비었다는 표시 끔 / 구경만도 화살표.

## 증거
- `pnpm run check:pr`: PASS=5 FAIL=0 (typecheck · lint · 단위 119 passed).
- `git push`: pre-push 훅(리포 전체 시험) 통과, `--no-verify` 안 씀.
- CI 통과: route · changes-filter · check · markers-and-forbidden. 미검증: heavy-mac-cd · heavy-mac-pos.
- 진짜 AI · WhatsApp · 결제 호출 0.

## 선택
- 화살표의 글: 가) 함수가 한국어로 / 나) 뜻과 분만 주고 글은 화면이. **나** 채택. 이 앱은 화면 글을 `text.ts` 에만 두게 시험이 막는다.
- 계산 자리: 가) 설계서대로 contracts `flow.ts` / 나) admin 안. **나** 채택. 일감이 contracts 를 막았다.

## 지시와 다른 것
- 첫 push 목표는 15분이었다. push 는 12:33 WIB 전에 끝났고, 훅이 전체 시험을 돌려 몇 분 걸렸다.

## 다음 일감으로
- **L6-2 화면**: `793b6a9e`(로컬 가지 M0-1219-CA, 워크트리 `~/projects/storeport-wts/M0-1219-CA`)에 세 칸 화면 · 바뀐 곳 비교 함수 · 스샷이 있다. push 가 안 됐으니 **이 워크트리를 지우지 말 것.** 이 커밋은 이번에 검토하지 않았다.
- 빠른 봇이 "사람만" 이야기를 찾으면 똑똑한 봇을 건너뛰고 바로 사람에게 간다. 설계서 그림에 없는 길이라 안 넣었다. 그릴지 L6-2 에서 정한다.

이연 순증감: +1 (새로 미룬 것 1 = 건너뛰는 길 · 끝낸 미룬 것 0. L6-2 는 원래 나뉜 일감이라 세지 않음)
