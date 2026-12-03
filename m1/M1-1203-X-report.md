#341 CI 4/4 ✓ · 원인: package-lock.json 미동기 + CartPanel estimatedItemSize 누락 + prettier 오류

## 결과

- assertions ✅ pass
- flow-tests ✅ pass
- lint ✅ pass
- unit-tests ✅ pass

## 원인 및 조치

### 1차 실패 (npm ci EUSAGE — 4개 전체)
- **원인**: `expo-modules-core: "^58.2.1"` 이 package.json devDependencies에 추가됐지만 package-lock.json이 미동기 (`58.0.30` 기록)
- **조치**: worktree `/Users/kyu.lee/projects/pos-wts/M1-1203-V`에서 `npm install --legacy-peer-deps` → `package-lock.json` 커밋 push

### 2차 실패 (assertions · lint)
- **assertions**: `m3-1105-ap-assertions.mjs` — CartPanel FlashList에 `estimatedItemSize` 누락
- **lint**: `components/cart/CartPanel.tsx` line 60 — union type prettier 형식 오류 (`({...}) | X` → `| ({...})\n  | X`)
- **조치**: `estimatedItemSize={100}` 추가 + union type 형식 수정 커밋 push

## 커밋

| SHA | 내용 |
|-----|------|
| `297d8fc` | fix(deps): package-lock.json expo-modules-core 58.2.1 동기화 |
| `a1408b2` | fix(cart): CartPanel FlashList estimatedItemSize 추가 · union type prettier 수정 |
