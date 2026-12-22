R0-1219-EL · storeport #753 APPROVE · blocker 0 nit 1 · 본 head 7992c74af360d0185c5f1a061ed8b97d0cd5dd99

**쉬운 말 결론**
1. 정말 되나: 된다. 폰 크기에서 대화창 · 접힌 줄 · 사람 연결 상자가 진한 회색 연기 유리로 보이고, 밝은 상품 화면과 한눈에 갈린다. 흰 글씨도 잘 읽힌다.
2. 안전한가: 안전하다. 다른 Wing 화면의 모양은 바뀌지 않고, 기존 시험도 초록이다. 단, **진짜 iPhone 에서 뒤가 흐려지는 모습은 아직 아무도 못 봤다.**
3. 머지해도 되나: 된다. 손님에게 내보내기 전에 iPhone 으로 한 번만 보면 된다.

**Kyu 확인 항목**: Wing — iPhone Safari 로 상품 화면에서 대화창을 열어, 뒤의 상품 글자가 뿌옇게 흐려지는지 본다. 글자가 또렷이 비치면 고쳐야 한다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/753#pullrequestreview-6457414028 (`storeport/pull/753` 맞음 · 올린 뒤 다시 확인)
- 같은 계정이라 승인 버튼은 막혔다. COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 적었다.

## 미검증
- 진짜 iPhone · Safari 의 흐림. playwright WebKit 화면에서는 뒤 상품 글자가 비쳐 보였다.
- 우리 코드가 없는 빈 페이지에 같은 CSS 만 넣어도 흐려지지 않았다. 그래서 시험 도구의 한계로 보고 blocker 로 세지 않았다.
- 이 맥의 Safari 엔진(WKWebView) 스냅샷도 빈 페이지에서 흐림을 담지 못했다. Xcode 가 없어 iPhone 시뮬레이터는 못 썼다.

## [REQ] 결과
1. 스샷: 390x844 상품 화면 · Chrome 과 WebKit 각각 펼침 · 접힌 줄 · 사람 연결 상자, 모두 6장.
   - 자리: `/private/tmp/claude-501/s/514028132517/scratchpad/shots/{chromium,webkit}-{open,folded,handoff}.png` (임시 폴더라 재부팅하면 사라질 수 있다)
2. 대비(기준 4.5 · Chrome 에 그려진 색으로 잼 · WebKit 도 가장 밝은 점 기준으로 0.02 안에서 같음):

| 뒤 | 자리 | 흰 글씨 | 옅은 글씨 |
|---|---|---|---|
| 흰색 | 창 | 7.22 | 6.22 |
| 흰색 | 사람 연결 상자 | 5.48 | 4.71 |
| 상품 사진 | 창 | 7.56 | 6.51 |
| 상품 사진 | 사람 연결 상자(가장 밝은 점) | 5.72 | 4.93 |
| 고정 묶음(두 경우 같음) | 입력 칸 | 5.72 | 4.93 |

   쓰기 전의 흐린 "ASK" 와 화살표는 의뢰대로 일부러 흐린 것이라 재지 않았다.
3. CSS: 빌드한 CSS 에 `-webkit-backdrop-filter:blur(18px)` 가 남아 있다. 같은 소스를 옛 postcss 설정과 새 설정으로 빌드해 비교하니, 달라진 것은 `backdrop-filter` 의 `-webkit-` 줄과 `@supports` 조건뿐이다.
4. 색: 대화창 코드에 날값 색 없음. 값은 `tokens.css` 에만 있다.
- 흐림을 모르는 브라우저에서는 비치지 않는 차콜로 나온다(시험 통과).

## nit
- `with-tokens.js:229` 의 `colorScheme: "dark"` 때문에 안 쓰는 CSS 약 7.5KB(압축 전)가 모든 화면에 같이 나간다. 보이는 것은 바뀌지 않는다. 이 한 줄을 `.css` 파일로 옮기면 빠진다.

## 돌린 것
- `node --test src/wing/*.test.mjs src/wing/*/*.test.mjs src/modules/ask/*.test.mjs` → 173 통과 / 0 실패.
- `bash e2e/run.sh ask-box.spec.ts --project phone-390 --project laptop-1280` → 종료 0 · 21 통과 / 0 실패 / 5 건너뜀(폰 전용).
- 같은 시험을 WebKit 390 에서 창 · 끌기 · 연기 유리만 골라(`-g`) → 종료 0 · 5 통과. 나머지 시험은 WebKit 에서 돌리지 않았다.
- 스샷 · 대비 스크립트: Chrome 종료 0. WebKit 은 첫 번째에 새 탭을 만들다 시간 초과(종료 1), 다시 돌려 종료 0. 왜 멈췄는지는 찾지 않았다.
- CI(리뷰 시작 때): check · markers-and-forbidden · route · changes-filter · heavy-mac 3종 통과 · heavy-cloud 건너뜀.
- 스샷 · 대비를 잴 때 브라우저의 바깥 호출 0(두 브라우저). 상담봇 · 결제사 · 코드 발송은 가짜를 썼다. 진짜 AI · WhatsApp · 결제 호출 0.
- 코드 수정 · push 없음. 내가 만든 시험 DB · 서버 · 워크트리는 치웠다.

이연 순증감: +1 (새로 미룸 1 = 위 nit · 끝낸 미룬 것 0 · iPhone 확인은 M2-1219-DA 가 이미 셈)
