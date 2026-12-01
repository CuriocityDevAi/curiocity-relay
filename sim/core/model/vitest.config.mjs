// vitest 가 코어 테스트 + 어댑터(apps/*) 테스트 둘 다 수집하게.
// 실행 위치는 sim/core/model/ 이지만 include 는 상위 sim/ 를 훑는다.
import { defineConfig } from "vitest/config";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const simRoot = resolve(__dirname, "..", "..");

export default defineConfig({
  test: {
    include: [
      resolve(__dirname, "__tests__/**/*.test.js"),
      resolve(simRoot, "apps/*/__tests__/**/*.test.js"),
      resolve(simRoot, "apps/*/model/__tests__/**/*.test.js"),
    ],
    // MEROS 경로 열거(@xstate/graph getSimplePaths)가 state 수가 많아 수십 초
    // 걸림. impact/rebase-trace 테스트는 mutated 머신으로도 돌려야 해 넉넉히.
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
