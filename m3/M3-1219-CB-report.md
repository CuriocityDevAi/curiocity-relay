M3-1219-CB · Air 정리 · 디스크 빈 자리 0.49GB→15GB · 공유 메모리 30칸→5칸(32칸 중) · 지운 17.3GB

**쉬운 말 결론**
1. 디스크에 자리가 났다. 빈 자리가 486MB(작업 중 232MB까지 줄었음)에서 15GB가 됐다.
2. 시험 DB 자리도 났다. 안 쓰는 시험 DB 15개를 멈췄고, M0-1219-CG 폴더에서 시험 DB 를 띄우는 시험이 통과했다(21건). 남은 커밋 3개를 막던 두 가지(디스크 · DB 자리)는 풀렸다. push 는 하지 않았다.
3. 다시 찰 수 있다. 일감마다 만든 작업 폴더에 `node_modules` 가 쌓이는데(169곳), 승인 목록에 없어 지우지 않았다. Kyu 가 정하면 된다.

**먼저 알아 둘 것**
- **pnpm 보관함이 거의 다 비었다.** `pnpm store prune`(승인된 것) 뒤 4,739MB → 19MB. 다음 `pnpm install` 은 인터넷에서 다시 받으므로 느리고, `--offline` 설치는 안 된다. 이미 설치된 폴더는 그대로다.
- **8094 가 응답하지 않는다**(연결 거부 · 8095 는 200). 정리 전에 재 두지 않아 언제부터인지 모른다. 내가 멈춘 프로세스는 아래 시험 Postgres 15개뿐이다. 켜지 않고 그대로 두었다.
- 중간 push 는 없었다. 리포트를 러너만 올리게 한 지시를 따랐다.

## 전 / 후

| | 전 (19:11 WIB) | 후 (19:28 WIB) |
|---|---|---|
| 디스크 빈 자리(`df -h`) | 486MB · 100% | 15GB · 93% |
| 공유 메모리 칸 | 30 | 5 |
| 떠 있는 Postgres | 18 | 3 |

지운 크기(17.3GB)는 `du` 로 잰 값이다. 실제로 는 자리(약 14.5GB)와 다른 까닭은 재지 않았다(파일을 나눠 쓰는 APFS 방식과 그동안 새로 쓴 파일일 수 있음).

## 지운 것

| 무엇 | 크기 |
|---|---|
| 시험 DB 폴더 125개(멈춘 것 15 + 이미 꺼져 있던 것 110) | 1.9GB |
| `apps/wing/.next/cache` 22곳 | 6.4GB |
| 임시 폴더의 jest · node · v8 · metro · playwright 캐시 5개 | 4.5GB |
| pnpm 보관함 (4,304 패키지) | 4.6GB |
| 주인이 죽은 공유 메모리 10칸(`ipcrm`) | - |

- 멈춘 15개는 접속 0 · 기본 DB 하나뿐인 것을 보고 멈췄다. 이름에 만든 프로세스 번호가 있는 9개는 그 프로세스가 죽은 것도 확인했다.
- 공유 메모리 10칸은 접속 0 · 만든 프로세스 죽음 · 크기 56바이트(이 맥의 Postgres 칸과 같은 크기)를 모두 만족한 것만 지웠다.
- 큰 폴더 상위 20 가운데 Library/Containers · Application Support · Caches · Downloads 전체 크기는 45초 안에 안 끝나 미검증이다.

## 지우지 않은 것 (Kyu 가 정할 목록)

| 무엇 | 크기 | 왜 두었나 |
|---|---|---|
| 작업 폴더의 `node_modules` 169곳 | 재 본 두 곳은 하나에 약 2.1~2.2GB. 파일을 나눠 쓸 수 있어 실제로 날 자리는 모름 | 승인 목록에 없음. 보관함이 비어 다시 설치하려면 내려받아야 함 |
| 임시 폴더의 옛 설계심 시험 폴더(`sim-own-*` 21개 · `toy-record-*` 2개) | 약 1.1GB | 2개는 git 워크트리로 등록돼 있고, 안을 다 보지 않음 |
| `~/.hub-runner/sim-build` | 5.9GB | 지금 도는 설계심이 씀 |
| 쓰는 중인 `.next/cache` 3곳(hub-m2 · m2-bs · M1-1219-AN) | 약 1.1GB | 그 폴더에서 도는 프로세스가 있음 |
| Playwright 브라우저 옛 판 | 전체 2.4GB | 어느 판을 쓰는지 확인하지 않음 |
| Zwift 앱 데이터 | 3.5GB | 개인 앱 |
| 부모 없이 남은 `medusa develop` 스무 개쯤(길게는 8일째) | - | 프로세스 정리는 시험 Postgres 만 승인됨 |

## 내기 전에
- 허브가 지금 쓰는 임시 DB 를 지우지 않는지: **확인.** 만든 프로세스가 살아 있던 `careagent-admin-1021` 은 남겼고 끝에도 떠 있었다. 설계심 DB(8388)와 homebrew Postgres 도 떠 있다.
- 설계심 ds wing on: **미검증**(Kyu 가 확인). 8095 는 정리 뒤 200.
- push 안 된 커밋 3개: M0-1219-CG 4ff6a5f8 · M1-1219-CH 6c23fb5e · M2-1219-CG 4bc1585c 모두 그 폴더의 HEAD 그대로 · 고친 파일 0.
- 시험 DB 띄우기: M0-1219-CG 의 `careagent-brain` 에서 `vitest run tests/postgres-store.test.ts` → 종료 0 · 21 통과 · 3.7초 · 끝난 뒤 남은 DB 폴더 0. 이 시험 하나만 돌렸고 pre-push 전체는 미검증.
- 범용 5항: 해당 없음(코드 · PR 없음).

## 다음 일감으로
1. 끝난 작업 폴더의 `node_modules` 지우기(Kyu 승인 필요).
2. 오래 남은 `medusa develop` 정리(Kyu 승인 필요).
3. 옛 `sim-own-*` · `toy-record-*` 폴더 확인 뒤 지우기.

이연 순증감: +1 (새로 미룬 것 3 − 끝낸 것 2: 디스크 부족 · 주인 없는 시험 DB)

## 지운 경로 전체
pnpm 보관함: `~/Library/pnpm/store` (prune)

```
40 MB  /tmp/careagent-pg-9fTnWY
39 MB  /tmp/careagent-pg-F525q0
40 MB  /tmp/careagent-pg-hTOeSX
40 MB  /tmp/careagent-pg-WOf5mG
40 MB  /tmp/careagent-admin-22382-QSkuk1
40 MB  /tmp/careagent-admin-25351-vf3w3y
40 MB  /tmp/careagent-admin-51961-jsidnh
40 MB  /tmp/careagent-admin-53820-5AzD1w
39 MB  /tmp/careagent-admin-53824-EsM4oH
40 MB  /tmp/careagent-admin-53825-aYiFmw
39 MB  /tmp/careagent-admin-53826-mVMO4v
40 MB  /tmp/careagent-admin-53827-JnO69b
40 MB  /tmp/careagent-admin-67820-9Bgofz
39 MB  /tmp/wall-Ogd3rT
39 MB  /tmp/wall-afUgVW
40 MB  /tmp/careagent-pg-0aTvpA
38 MB  /tmp/careagent-pg-0ib8lN
40 MB  /tmp/careagent-pg-1g1w3C
0 MB  /tmp/careagent-pg-32C0mI
0 MB  /tmp/careagent-pg-403m4H
0 MB  /tmp/careagent-pg-46hWom
38 MB  /tmp/careagent-pg-6O9Gvy
0 MB  /tmp/careagent-pg-6ssCs8
0 MB  /tmp/careagent-pg-79anQc
38 MB  /tmp/careagent-pg-8Cu2nV
0 MB  /tmp/careagent-pg-8Lc49z
0 MB  /tmp/careagent-pg-8mPiNo
0 MB  /tmp/careagent-pg-9rkapE
40 MB  /tmp/careagent-pg-9vn89M
0 MB  /tmp/careagent-pg-a52g7N
0 MB  /tmp/careagent-pg-aAhCpO
0 MB  /tmp/careagent-pg-Ad2xi9
38 MB  /tmp/careagent-pg-AhzpR1
39 MB  /tmp/careagent-pg-aR2Efj
0 MB  /tmp/careagent-pg-Aypldm
0 MB  /tmp/careagent-pg-c62BPW
0 MB  /tmp/careagent-pg-cgQpdb
38 MB  /tmp/careagent-pg-cgr0BS
0 MB  /tmp/careagent-pg-cJPzgX
0 MB  /tmp/careagent-pg-DcTAPw
0 MB  /tmp/careagent-pg-DESo9q
38 MB  /tmp/careagent-pg-DhpEcN
38 MB  /tmp/careagent-pg-e3TGTa
0 MB  /tmp/careagent-pg-etiqTW
0 MB  /tmp/careagent-pg-F0DmJ7
0 MB  /tmp/careagent-pg-FefMJv
38 MB  /tmp/careagent-pg-FQdfrJ
0 MB  /tmp/careagent-pg-fVdtr6
38 MB  /tmp/careagent-pg-ggMyV0
0 MB  /tmp/careagent-pg-ggrVjf
0 MB  /tmp/careagent-pg-GkyVK2
0 MB  /tmp/careagent-pg-GSkZCJ
0 MB  /tmp/careagent-pg-h0nEsJ
38 MB  /tmp/careagent-pg-H5QT2k
38 MB  /tmp/careagent-pg-h7HPow
0 MB  /tmp/careagent-pg-H8GnQW
0 MB  /tmp/careagent-pg-HKvOsR
40 MB  /tmp/careagent-pg-iVEfBU
0 MB  /tmp/careagent-pg-jdiYzp
38 MB  /tmp/careagent-pg-jF1qxn
0 MB  /tmp/careagent-pg-JMNtMC
0 MB  /tmp/careagent-pg-juymAZ
0 MB  /tmp/careagent-pg-k6riz7
0 MB  /tmp/careagent-pg-KhGP6P
0 MB  /tmp/careagent-pg-Kxb2Cf
0 MB  /tmp/careagent-pg-KZqX2n
0 MB  /tmp/careagent-pg-lYFxKh
39 MB  /tmp/careagent-pg-LyjCbK
38 MB  /tmp/careagent-pg-m6fu6i
0 MB  /tmp/careagent-pg-nRlUzo
0 MB  /tmp/careagent-pg-p2SURo
0 MB  /tmp/careagent-pg-piU4oA
40 MB  /tmp/careagent-pg-Q4rJvn
0 MB  /tmp/careagent-pg-QL6RoC
0 MB  /tmp/careagent-pg-QNdZTN
0 MB  /tmp/careagent-pg-qTUH6Y
0 MB  /tmp/careagent-pg-r8W8JC
0 MB  /tmp/careagent-pg-RFe6RJ
0 MB  /tmp/careagent-pg-rH8iJb
38 MB  /tmp/careagent-pg-Rk82jJ
0 MB  /tmp/careagent-pg-rNZ4xH
0 MB  /tmp/careagent-pg-RPjVTe
40 MB  /tmp/careagent-pg-Rr0Ntt
38 MB  /tmp/careagent-pg-Sai3jU
0 MB  /tmp/careagent-pg-seNW0y
0 MB  /tmp/careagent-pg-sMrLjA
38 MB  /tmp/careagent-pg-sV9qvM
0 MB  /tmp/careagent-pg-T9DqhB
0 MB  /tmp/careagent-pg-tdVayS
0 MB  /tmp/careagent-pg-TeyNcG
38 MB  /tmp/careagent-pg-tKWmnZ
0 MB  /tmp/careagent-pg-uhTAy7
0 MB  /tmp/careagent-pg-Ukh6lz
0 MB  /tmp/careagent-pg-UKhsyZ
38 MB  /tmp/careagent-pg-uOjw4T
0 MB  /tmp/careagent-pg-V9CPws
38 MB  /tmp/careagent-pg-vBhh3y
0 MB  /tmp/careagent-pg-Vjk5iv
0 MB  /tmp/careagent-pg-VsiZ47
0 MB  /tmp/careagent-pg-wWL3q2
40 MB  /tmp/careagent-pg-XHdZ5u
0 MB  /tmp/careagent-pg-xqhPx1
0 MB  /tmp/careagent-pg-xTw0d6
0 MB  /tmp/careagent-pg-XVfZ0H
0 MB  /tmp/careagent-pg-yaU4jH
40 MB  /tmp/careagent-pg-yBLDoM
0 MB  /tmp/careagent-pg-yCaM3T
0 MB  /tmp/careagent-pg-Ycets7
0 MB  /tmp/careagent-pg-yLl1EH
0 MB  /tmp/careagent-pg-ym6JO2
0 MB  /tmp/careagent-pg-ywSllO
0 MB  /tmp/careagent-pg-Z404Yv
0 MB  /tmp/careagent-pg-Z4krSn
0 MB  /tmp/careagent-pg-ZHsk9U
40 MB  /tmp/careagent-admin-11713-AxIU1Q
0 MB  /tmp/careagent-admin-12574-KFbp9a
40 MB  /tmp/careagent-admin-20402-zEijSf
0 MB  /tmp/careagent-admin-21337-uBpko8
0 MB  /tmp/careagent-admin-24444-wdN4ob
0 MB  /tmp/careagent-admin-32453-VGRDC4
0 MB  /tmp/careagent-admin-52775-Cm4uHW
40 MB  /tmp/careagent-admin-55180-k39i8o
0 MB  /tmp/careagent-admin-56263-kpQSzG
40 MB  /tmp/careagent-admin-68016-y6MY8a
0 MB  /tmp/careagent-admin-68818-RGwwaQ
375 MB  ~/projects/storeport-wts/M3-1219-AO/apps/wing/.next/cache
354 MB  ~/projects/storeport-wts/M1-1219-CE/apps/wing/.next/cache
370 MB  ~/projects/storeport-wts/M3-1219-F/apps/wing/.next/cache
360 MB  ~/projects/storeport-wts/M3-1219-AW/apps/wing/.next/cache
322 MB  ~/projects/storeport-wts/M3-1219-BV/apps/wing/.next/cache
349 MB  ~/projects/storeport-wts/M3-1219-T/apps/wing/.next/cache
352 MB  ~/projects/storeport-wts/M0-1219-X/apps/wing/.next/cache
366 MB  ~/projects/storeport-wts/M3-1219-P/apps/wing/.next/cache
349 MB  ~/projects/storeport-wts/M3-1219-V/apps/wing/.next/cache
263 MB  ~/projects/storeport-wts/M1-1219-BG/apps/wing/.next/cache
363 MB  ~/projects/storeport-wts/M3-1219-J/apps/wing/.next/cache
294 MB  ~/projects/storeport-wts/M3-1219-M/apps/wing/.next/cache
353 MB  ~/projects/storeport-wts/M3-1219-AK/apps/wing/.next/cache
280 MB  ~/projects/storeport-wts/R0-1219-CQ/apps/wing/.next/cache
53 MB  ~/curiocity-live/storeport-wts/M2-1219-BO/apps/wing/.next/cache
362 MB  ~/curiocity-live/storeport-wts/M3-1219-Q/apps/wing/.next/cache
0 MB  ~/curiocity-live/storeport-wts/M3-1219-BX/apps/wing/.next/cache
336 MB  ~/curiocity-live/storeport-wts/M0-1219-BG/apps/wing/.next/cache
367 MB  ~/curiocity-live/storeport-wts/M3-1219-BW/apps/wing/.next/cache
354 MB  ~/curiocity-live/storeport-wts/M0-1219-AL/apps/wing/.next/cache
291 MB  ~/curiocity-live/storeport-wts/M0-1219-Z/apps/wing/.next/cache
0 MB  ~/curiocity-live/storeport-wts/M0-1219-BP/apps/wing/.next/cache
2748 MB  $TMPDIR/jest_dx
891 MB  $TMPDIR/node-compile-cache
377 MB  $TMPDIR/v8-compile-cache-501
377 MB  $TMPDIR/metro-cache
183 MB  $TMPDIR/playwright-transform-cache-501
```
