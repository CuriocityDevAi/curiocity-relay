# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: approval-empty.e2e.spec.mjs >> 그래도 정답지에 넣기 = 까닭을 적어야 눌린다 → 목록에 "확인할 값 없음" · 안 누른 레인 줄도 남는다
- Location: scripts/__tests__/sim-approval-empty/approval-empty.e2e.spec.mjs:70:1

# Error details

```
Test timeout of 150000ms exceeded.
```

```
Error: page.waitForRequest: Test timeout of 150000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e3]:
    - button "사이드바 닫기 (⌘\\)" [expanded] [ref=e4] [cursor=pointer]: ≡
    - complementary "사이드바" [ref=e5]:
      - generic [ref=e6]: 설계심
      - generic [ref=e8]:
        - generic [ref=e9]:
          - heading [level=3] [ref=e10]:
            - button "제안" [expanded] [ref=e11] [cursor=pointer]:
              - generic [aria-hidden] [ref=e12]: ▾
          - generic [ref=e14]: 오케가 올린 제안이 여기 모여요
        - heading [level=3] [ref=e17]:
          - button "경로 목록 0" [ref=e18] [cursor=pointer]:
            - generic [aria-hidden] [ref=e19]: ▸
            - generic [ref=e20]: 경로 목록
            - generic [ref=e21]: "0"
      - status "접수 상태" [ref=e23]:
        - generic [ref=e24]: 감시 장치 기록 없음
  - generic [ref=e28]:
    - banner [ref=e30]:
      - generic [ref=e31]:
        - generic [ref=e32]: 설계심 · 전구 켜기/끄기 (견본 앱)
        - generic [ref=e33]: 전구 켜기/끄기 (견본 앱)
        - generic [ref=e34]: "구성: 전구 조작 + 전구 상태 표시"
        - generic "최신 빌드 (캐시)" [ref=e35]: POS fork@84e3a7e
        - generic "최신 빌드 (캐시)" [ref=e36]: CD fork@062e467
      - generic [ref=e37]:
        - generic "켜면 이번에 보내는 말풍선 전부가 시험 칸(_test/)으로 가서 일감이 생기지 않아요 · 보내고 나면 다시 꺼져요" [ref=e38] [cursor=pointer]:
          - checkbox "시험으로 보내기 (일감 안 만듦)" [ref=e39]
          - text: 시험으로 보내기 (일감 안 만듦)
        - button "오케에게 보내기 ⌘O" [ref=e40] [cursor=pointer]
    - generic [ref=e43]:
      - generic [ref=e44]: 클릭 = 조작 · Shift + 클릭 = 말풍선 대상 · Esc = 선택 해제
      - button "? 전체 안내" [ref=e45] [cursor=pointer]
    - generic [ref=e47]:
      - region "타임라인 · 펼침" [ref=e48]:
        - generic [ref=e49]:
          - generic [ref=e50]: 타임라인
          - generic [ref=e53]:
            - button "말풍선 켜짐" [pressed] [ref=e54] [cursor=pointer]
            - button "보낸 말풍선" [ref=e55] [cursor=pointer]
            - button "경로 목록" [ref=e56] [cursor=pointer]
            - button "통과로 종료" [disabled] [ref=e57]
            - button "실패로 종료" [disabled] [ref=e58]
            - button "버리기" [disabled] [ref=e59]
            - button "⌃ 접기" [expanded] [ref=e60] [cursor=pointer]
        - generic [ref=e61]: 틀린 곳이 있으면 Shift + 클릭으로 짚은 뒤 "실패로 종료"를 눌러요.
        - generic [ref=e62]:
          - generic [ref=e63]:
            - generic [ref=e64]: 전구 조작
            - generic [ref=e65]: —
          - generic [ref=e67]:
            - generic [ref=e68]: 전구 상태 표시
            - generic [ref=e69]: —
      - dialog "경로 승인" [ref=e72]:
        - generic [ref=e73]:
          - generic [ref=e74]: 경로 승인
          - generic [ref=e75]: 이상 없음
          - button "닫기" [ref=e76] [cursor=pointer]: ✕
        - alert [ref=e77]: 확인할 값이 없어 정답지로 쓸 수 없어요. 보통은 [버리기]예요.
        - generic [ref=e78]: 설계심 도구 문제 말풍선을 못 보냈어요 (기록 없음) — 다시 눌러 주세요
        - button "이 경로에는 자동으로 확인할 값이 없었어요" [disabled] [ref=e80] [cursor=pointer]
        - generic [ref=e81]:
          - generic [ref=e82]: 확인할 값이 없는데도 넣는 까닭 (화면 순서만 볼 때)
          - textbox "확인할 값이 없는데도 넣는 까닭 (화면 순서만 볼 때)" [ref=e83]: 화면 순서만 본다
          - button "까닭을 적고 넣기" [ref=e84] [cursor=pointer]
        - generic [ref=e85]:
          - button "취소" [ref=e86] [cursor=pointer]
          - button "버리기" [ref=e87] [cursor=pointer]
    - generic [ref=e90]:
      - region "전구 조작" [ref=e91]:
        - generic [ref=e92]:
          - generic [ref=e93]:
            - generic [ref=e94]: 전구 조작
            - combobox "기기 해상도 프리셋" [ref=e95]:
              - option "기본" [selected]
            - button "화면 전체" [ref=e96] [cursor=pointer]
          - generic [ref=e97]: 480×400 · 480×400 · ×0.90
        - generic [ref=e98]:
          - iframe [ref=e100]:
            - generic [ref=f1e1]:
              - heading "전구 조작" [level=1] [ref=f1e2]
              - generic [ref=f1e3]: 💡
              - paragraph [ref=f1e4]: "off"
              - button "켜기/끄기" [ref=f1e5] [cursor=pointer]
              - paragraph
          - generic: 전구 조작 연결 대기 — iframe 로드 안 됨
        - generic "프레임 크기 조절 손잡이" [ref=e101]
      - region "전구 상태 표시" [ref=e102]:
        - generic [ref=e103]:
          - generic [ref=e104]:
            - generic [ref=e105]: 전구 상태 표시
            - combobox "기기 해상도 프리셋" [ref=e106]:
              - option "기본" [selected]
            - button "화면 전체" [ref=e107] [cursor=pointer]
          - generic [ref=e108]: 480×400 · 480×400 · ×0.90
        - generic [ref=e109]:
          - iframe [ref=e111]:
            - generic [ref=f2e1]:
              - heading "전구 상태 표시" [level=1] [ref=f2e2]
              - paragraph [ref=f2e4]: "off"
          - generic: 전구 상태 표시 연결 대기 — iframe 로드 안 됨
        - generic "프레임 크기 조절 손잡이" [ref=e112]
```

# Test source

```ts
  1   | // M2-1219-A — 확인할 값이 0개인 길은 승인 창에서 막고 [버리기]를 권한다 · 중간에서 끝난 길은 한 줄만 · 옛 길 표시.
  2   | // 실행: npx playwright test -c scripts/__tests__/sim-approval-empty [--project meros-pos-cd|sample-toy]  (--repeat-each 3)
  3   | //   레인 id · 이름 · 끝 화면 이름은 설정에서 읽는다. 단계를 실제로 누를 수 없는 앱(견본 앱)은 단계를 만들어 넣는다.
  4   | import { test, expect } from '@playwright/test';
  5   | import { frameOf, readLanes, waitLanes } from '../sim-flow2-timeline-select/lanes.mjs';
  6   | 
  7   | const SHOTS = process.env.SHOT_DIR; // 있으면 화면 사진을 남긴다
  8   | const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
  9   | const EMPTY = '확인할 값이 없어 정답지로 쓸 수 없어요. 보통은 [버리기]예요.';
  10  | const shot = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${info.project.name}-${name}.png` }) : null);
  11  | const steps = (page) => page.evaluate(() => window.currentWalk().steps.length);
  12  | let errors, lanes, approvals;
  13  | 
  14  | test.beforeEach(async ({ page }, info) => {
  15  |   errors = []; approvals = 0;
  16  |   page.on('pageerror', (e) => errors.push(e.message));
  17  |   page.on('dialog', (d) => d.accept());
  18  |   page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/sim/approvals')) approvals += 1; });
  19  |   await page.goto('/');
  20  |   await page.waitForFunction(() => (window.__shell_state__?.config?.apps ?? []).length > 0);
  21  |   lanes = await readLanes(page);
  22  |   await waitLanes(page, lanes, info.project.metadata.ready);
  23  |   for (const r of info.project.metadata.reset ?? []) {
  24  |     const el = r.testid ? frameOf(page, lanes[0]).getByTestId(r.testid) : frameOf(page, lanes[0]).locator(r.css);
  25  |     for (let i = 0; i < 5 && await el.first().isVisible(); i++) { await el.first().click(); await page.waitForTimeout(900); }
  26  |   }
  27  |   await page.evaluate(() => { window.takeEvidence(); Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: {}, sel: [] }); window.render(); });
  28  | });
  29  | test.afterEach(() => expect(errors.filter((m) => /is not defined|is not a function|Cannot read/.test(m))).toEqual([]));
  30  | 
  31  | // 상품만 담은 길 = project 의 walk 앞 두 번 · walk 가 없는 앱은 단계를 만들어 넣는다.
  32  | async function shortWalk(page, info, presses = 2) {
  33  |   const walk = info.project.metadata.walk;
  34  |   if (!walk) {
  35  |     await page.evaluate((app) => { const s = window.__shell_state__; s.steps = [1, 2].map((n) => ({ n, app, kind: 'click', testid: 't' + n, testids: ['t' + n], label: 't' + n, screen: null, t: Date.now() })); s.currentStep = 2; window.render(); }, lanes[0]);
  36  |     return;
  37  |   }
  38  |   for (const w of walk.slice(0, presses)) {
  39  |     const el = w.testid ? frameOf(page, lanes[0]).getByTestId(w.testid) : frameOf(page, lanes[0]).locator(w.css);
  40  |     await (w.text ? el.filter({ hasText: new RegExp(w.text, 'i') }) : el).first().click();
  41  |     await page.waitForTimeout(900);
  42  |   }
  43  |   await page.waitForTimeout(4000);
  44  | }
  45  | async function end(page) {
  46  |   await tid(page, 'end-path').first().click();
  47  |   await expect(tid(page, 'ap-backdrop')).toBeVisible();
  48  |   await expect(page.locator('.ap-loading')).toHaveCount(0);
  49  | }
  50  | 
  51  | test('값 0개 → 막는 글 · 기본 단추 [버리기] · 승인 단추 없음 → 버리면 아무것도 저장되지 않는다', async ({ page }, info) => {
  52  |   await shortWalk(page, info);
  53  |   await end(page);
  54  |   await expect(tid(page, 'ap-empty')).toHaveText(EMPTY);
  55  |   await expect(tid(page, 'ap-approve')).toHaveCount(0);
  56  |   await expect(tid(page, 'ap-short')).toHaveCount(0);
  57  |   await expect(page.locator('.ap-foot .ap-approve')).toHaveText(['버리기']);
  58  |   await expect(tid(page, 'ap-cancel')).toBeVisible();
  59  |   await page.evaluate(() => window.__shell_confirm_approval__()); // 단추를 거치지 않고 불러도 안 들어간다
  60  |   await shot(page, info, '1-empty');
  61  |   await tid(page, 'ap-cancel').click();
  62  |   expect(await steps(page), '취소하면 길은 그대로').toBeGreaterThan(0);
  63  |   await tid(page, 'timeline-approve').or(tid(page, 'end-path')).first().click();
  64  |   await tid(page, 'ap-discard').click();
  65  |   await expect(tid(page, 'ap-backdrop')).toHaveCount(0);
  66  |   expect(await steps(page)).toBe(0);
  67  |   expect(approvals).toBe(0);
  68  | });
  69  | 
  70  | test('그래도 정답지에 넣기 = 까닭을 적어야 눌린다 → 목록에 "확인할 값 없음" · 안 누른 레인 줄도 남는다', async ({ page }, info) => {
  71  |   await shortWalk(page, info);
  72  |   const seen = await page.evaluate(() => Object.values(window.__shell_state__.stepLaneScreen).flatMap((x) => Object.keys(x)));
  73  |   await end(page);
  74  |   await tid(page, 'ap-force').click();
  75  |   await expect(tid(page, 'ap-force-save')).toBeDisabled();
  76  |   await tid(page, 'ap-force-reason').fill('   ');
  77  |   await expect(tid(page, 'ap-force-save')).toBeDisabled();
  78  |   await tid(page, 'ap-force-reason').fill('화면 순서만 본다');
  79  |   await expect(tid(page, 'ap-force-save')).toBeEnabled();
  80  |   await shot(page, info, '2-force');
> 81  |   const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/sim/approvals'));
      |                     ^ Error: page.waitForRequest: Test timeout of 150000ms exceeded.
  82  |   await tid(page, 'ap-force-save').click();
  83  |   const request = await sent, body = request.postDataJSON(), reply = await (await request.response()).json();
  84  |   expect(body.expectedValues).toMatchObject({ steps: [], no_values_reason: '화면 순서만 본다' });
  85  |   expect(reply.ok, JSON.stringify(reply)).toBe(true);
  86  |   await tid(page, 'path-list-open').click();
  87  |   await expect(tid(page, 'path-no-values', reply.path_id)).toHaveText('확인할 값 없음');
  88  |   await tid(page, 'path-row', reply.path_id).click();
  89  |   await expect(tid(page, 'path-detail', reply.path_id)).toContainText('저장된 정답 값이 없어요');
  90  |   const rows = tid(page, 'path-detail', reply.path_id).locator('[data-lane-app]');
  91  |   await expect(rows).toHaveCount(lanes.length); // 설정의 모든 레인
  92  |   for (const id of new Set(seen)) await expect(rows.and(page.locator(`[data-lane-app="${id}"]`)).locator('.tl-row-empty'), id + ' 줄이 비지 않음').toHaveCount(0);
  93  |   if (info.project.metadata.walk) expect(new Set(seen).size, '누르지 않은 레인의 화면도 기록됨').toBeGreaterThan(1);
  94  |   expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '가로 스크롤 없음').toBe(true);
  95  |   await shot(page, info, '3-list');
  96  | });
  97  | 
  98  | test('값이 있는데 끝 화면에 안 닿음 → 한 줄만 · 승인은 그대로 · 닿으면 줄이 없다 · 선언이 없으면 줄이 없다', async ({ page }, info) => {
  99  |   const done = await page.evaluate(() => window.__shell_state__.config.end_path?.done ?? null);
  100 |   // 값은 만들어 넣는다 — 여기서 보는 것은 창의 글과 단추다 (실제 결제 한 바퀴는 아래 시험).
  101 |   const put = (reach) => page.evaluate(([lane, reach]) => {
  102 |     const s = window.__shell_state__;
  103 |     window.takeEvidence();
  104 |     s.expectedCandidates = { candidates: [{ key: 'k', testid: 'k', app: lane, label_ko: '값', assert_type: 'exact' }], match_groups: [] };
  105 |     Object.assign(s, { pathHistory: {}, pathEnded: false, steps: [{ n: 1, app: lane, kind: 'click', testid: 't1', testids: ['t1'], label: 't1', screen: null, t: Date.now() }], currentStep: 1 });
  106 |     s.stepCandidateValues = { 1: { [lane + ':k']: { text: '7', visible: true, since: 0, last: 5000 } } };
  107 |     if (reach) s.stepLaneScreen = { 1: { [lane]: reach } };
  108 |     window.render();
  109 |   }, [lanes[0], reach]);
  110 |   await put(null);
  111 |   await end(page);
  112 |   await expect(tid(page, 'ap-empty')).toHaveCount(0);
  113 |   if (done) await expect(tid(page, 'ap-short')).toHaveText('이 길은 ' + done.label + '까지 가지 않았어요');
  114 |   else await expect(tid(page, 'ap-short')).toHaveCount(0);
  115 |   await expect(tid(page, 'ap-approve')).toBeEnabled();
  116 |   await shot(page, info, '4-short');
  117 |   await tid(page, 'ap-cancel').click();
  118 |   if (!done) return;
  119 |   await put(done.screens[0]);
  120 |   await end(page);
  121 |   await expect(tid(page, 'ap-short')).toHaveCount(0);
  122 |   await expect(tid(page, 'ap-approve')).toBeEnabled();
  123 | });
  124 | 
```