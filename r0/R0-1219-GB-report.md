R0-1219-GB · 여유 2.3 → 43.6 GB · 가) 13.0GB 나) 268개 지움 · 남김 158

## 쉬운 말 결론
1. **Air 여유가 2.3GB 에서 43.6GB 가 됐다.** 이 가운데 37.6GB 쯤이 이번에 지운 것이고, 약 3.8GB 는 지우기 전에 이미 저절로 늘어 있었다(까닭 모름).
2. **끝난 작업 폴더 426개 가운데 268개를 지웠다.** 158개는 직전 확인에서 숨은 파일 등이 나와 남겼다. 설계심 · 가게 DB · 켜 둔 서버는 그대로다.
3. **지운 폴더의 커밋은 모두 GitHub 에 있다.** 목록 밖의 것은 지우지 않았고, `--force` 는 쓰지 않았다.

**Kyu 가 고를 것(급하지 않음)**
- ① 남긴 158개도 지울까? 95개는 설계심이 만든 승인 대본이 GitHub 에 없이 들어 있다. 일부는 "재생 재료 없음 · 다시 승인 필요"라고 적혀 있어 똑같이 다시 못 만들 수 있다.
- ② 다) 173개 폴더 안의 부품(`node_modules` 등)도 지울까? 가) 표에는 들어가는 듯하지만, 일감에 "다) 는 손대지 않는다"가 있어 안 지웠다. 몇 GB 인지는 재지 않았다.

## 못 고친 것 · 알아둘 것
- **relay 리포의 `git fsck` 는 정상이 아니다(종료 18). 지우기 전에도 18 이었다.** "commit-graph parent list … too long" 한 줄은 전후가 같다. "없다"는 파일 이름은 돌릴 때마다 바뀌는데, 마지막 두 번(전 1 · 후 1)에 나온 것은 직접 읽으면 모두 있다. 빠른 찾기용 기록(commit-graph)이 깨진 것으로 보인다(추정). 러너 폴더라 고치지 않았다.
- 앞 리포트(EJ)는 나)에 숨은 파일이 0이라고 했지만, 실제로는 시험 결과 등이 든 폴더가 있었다.
- 10GB 가 비었을 때 한 줄 먼저 남기기는 하지 않았다. 러너 지시가 "리포트는 마지막에 한 번만"이라 그쪽을 따랐다.
- `lsof` 는 이 사용자의 프로세스만 본다. 다른 사용자(root)가 연 파일은 미검증.

## 가) 지운 것 — 약 13.0GB
| 무엇 | 여유 변화 |
| --- | --- |
| `~/.npm/_cacache` | 1.8GB |
| 임시 폴더의 `jest_dx` · `node-compile-cache` · `v8-compile-cache-501` · `clang` | 0.95GB |
| `sim-build/boot-one-shop` · `sim-build/wing-boot` | 0.9GB |
| `~/Library/Caches/Homebrew` · `~/Library/Caches/pnpm` | 0.4GB |
| 남긴 폴더 53곳의 `node_modules` 421 · `.medusa` 20 · `.next` 18 (모두 459개) | 9.0GB |

- 지운 나) 폴더 안의 부품은 폴더와 함께 지워져 나) 숫자에 들어 있다.
- `~/.npm/_cacache` 는 다른 작업이 npm 을 써서 이미 다시 생겼다(예상한 일).
- 숫자는 지우기 전후 여유의 차이다. 다른 작업이 같이 돌아 조금 섞였다.

## 나) 지운 것 — 268개 · 약 24.6GB
relay 129 · `~/projects/storeport-wts` 74 · `~/curiocity-live/storeport-wts` 61 · pos 3 · 그 밖 1. git 이 거절한 것 0.

- 폴더마다 지우기 직전에 다시 본 것: 진짜 폴더 · 고친 파일 · 안 올린 파일 · 숨은 파일 · 커밋이 GitHub 가지나 PR 에서 이어지는지 · 열린 PR · 이틀 안에 씀 · 쓰는 프로세스 · 부품을 빌려주는지. GitHub 목록은 묶음(5번)을 시작할 때마다 새로 받았다. 가장 긴 묶음은 18분이라 그 사이에 새로 열린 PR 은 못 잡는다.
- 숨은 파일 가운데 도구가 저절로 만드는 세 가지(`.husky/_` · `*.tsbuildinfo` · `next-env.d.ts`)만 있는 폴더는 지웠다.

## 남긴 158개
| 까닭 | 개수 |
| --- | --- |
| 설계심 승인 대본(`sim/verify/approved/*.spec.mjs`) | 95 |
| 시험 결과(`test-results` · `e2e/.out` · trace) | 41 |
| `.cache` 기록 | 12 |
| 부품을 빌려준다고 링크에 적힌 폴더 | 4 |
| 구운 화면 `dist` | 3 |
| 새로 PR 이 열려 있음 | 2 |
| 그 밖(`.expo` 캐시) | 1 |

부품을 빌려준다는 4개는 실제로는 부품이 이미 없다. 폴더 수정 시각이 12-13 인 것(M3-1213-G)을 확인했고, 이 폴더들은 이번에 지운 기록에도 없다.

## 전후
| | 전 | 후 |
| --- | --- | --- |
| 여유 | 2.3GB (11:42) · 지우기 직전 6.1GB (11:51) | 43.6GB (12:24) |
| 설계심 `ds status` | 꺼짐 | 꺼짐 · 글자까지 같음 |
| Postgres DB 이름 목록 | 81개 | 같음 (속 내용은 안 견줌) |
| 켜 둔 개발 서버 등 프로세스 | 30 | 30 (같은 pid) |
| 허브 작업 M2-1219-EK | 도는 중 | 리포트 내고 정상으로 끝남 · `hub-m2` 폴더 있음 |
| `git worktree list` relay | 392 | 263 (−130 · 그 사이 다른 작업 M2-1219-EL 이 1개 만듦) |
| `git worktree list` storeport | 252 | 117 (−135) |
| `git worktree list` pos | 20 | 17 (−3) |
| `git fsck --connectivity-only` storeport · pos | 0 · 0 | 0 · 0 |
| `git fsck --connectivity-only` relay | 18 | 18 (위 설명) |

## 내기 전에
- **GitHub 에 없는 커밋이나 안 올린 파일이 든 폴더를 지움**: 아니다. 268개 모두 직전 검사를 통과했다. 자동 생성 파일 세 가지는 예외로 위에 적었다.
- **목록에 없는 것을 지움**: 아니다. 지운 워크트리 268개와 목록을 견줘 밖에 있는 것 0 · 남긴 158개와 다) 173개 폴더는 모두 있음 · 내가 안 지웠는데 사라진 워크트리 0.
- **링크를 따라가 다른 폴더를 지움**: 아니다. 버리는 리포에서 링크 든 워크트리 2개를 지워 봤고 링크 끝은 그대로였다. 대상 268개에 바깥을 가리키는 링크는 0(5단계 깊이까지). 지운 뒤 깨진 링크를 훑어 내가 지운 곳을 가리키는 것 0.

## 선택 3줄
- 선택지: A 앞 리포트를 믿고 426개를 다 지움 · B 숨은 파일이 있으면 남김
- 채택: B (자동 생성 파일 세 가지만 예외)
- 이유: 되돌릴 수 없고, B 로도 37GB 넘게 비었다.

## 범용 5항
코드 0줄 · 가지 0 · PR 0 이라 다섯 가지 모두 해당 없음: 1 intake app · 2 레인 수 · 3 whereOf · 4 단계 사진 · 5 앱 이름과 경로.

## 다음 일감으로
1. 남긴 158개를 어떻게 할지(위 ①).
2. 다) 173개 안의 부품(위 ②).
3. relay 리포의 commit-graph 다시 만들기.

이연 순증감: +2 (새로 미룬 것 3 − 끝낸 것 1)

# 붙임
### 지운 268개 (이름과 커밋 — 되살릴 때 씀)
- `~/curiocity-live/pos-wts/` 3개: M2-1213-F(e8f8d19d) · M2-1217-AK(f63583a9) · M2-1217-E(ffdba56f)
- `~/curiocity-live/storeport-wts/` 61개: M0-1211-B(7879fe0d) · M0-1212-F(9358f0cc) · M0-1212-I(8bd736a8) · M0-1212-L(2cb1e6b5) · M0-1213-AF(1de6eeb4) · M0-1213-AH(265091d9) · M0-1213-C(0cbd081a) · M0-1213-D(36866641) · M0-1213-H(588b5fe0) · M0-1213-I(7817e09c) · M0-1213-O(412cc93f) · M0-1213-R(ac046ca2) · M0-1214-J(6e019c68) · M0-1214-P(930f358b) · M0-1216-B(45a119c1) · M0-1217-A(25ec8685) · M0-1217-F(4000af2e) · M0-1217-I(87f02a6a) · M0-1217-J(44cd625a) · M0-1217-L(9325e82e) · M0-1217-M(28c86050) · M0-1217-Q(266bc2ff) · M0-1217-W(5df92246) · M0-1219-BJ(598dbe93) · M0-1219-BN(c81a9fe9) · M0-1219-BP(3587b0a5) · M0-1219-BQ(bcedc42f) · M0-1219-CK(d7c0b76c) · M0-1219-D(98a99ceb) · M0-1219-R(007b1844) · M0-1220-A(982758dc) · M1-1212-Q(04ed0079) · M1-1213-AD(95d1cc13) · M1-1213-B(95905af4) · M1-1213-E(39061c9d) · M1-1217-H(da508c29) · M1-1217-J(80996ca0) · M1-1217-K(1f9aa9ac) · M1-1217-P(016da343) · M1-1217-S(38481eef) · M1-1217-U(b2082901) · M1-1217-V(0c36a99d) · M1-1219-AJ(0653c32d) · M1-1219-CI(97253dd7) · M1-1219-CY(e99fbc98) · M1-1219-K(ae143e61) · M2-1213-A(f43c24bc) · M2-1217-AA(7fda483b) · M2-1217-R(0fb913a7) · M2-1219-BO(2e0e0c44) · M2-1219-CR(d1e6eed1) · M3-1214-J(383cacce) · M3-1217-D(c6a9e823) · M3-1217-L(6a6ff96f) · M3-1219-BD(7e4ef602) · M3-1219-BR(268b1724) · M3-1219-BX(d66491f4) · M3-1219-X(2210a917) · R0-1217-AI(38481eef) · R0-1217-AM(b2082901) · R0-1217-AQ(0c36a99d)
- `~/projects/curiocity-relay-wts/` 129개: M0-1211-A(8cc372e4) · M0-1212-A(16f85db6) · M0-1212-B(90182658) · M0-1212-D(ac78fb76) · M0-1212-H(cc5098e3) · M0-1213-A(63a651cd) · M0-1213-AB(de674f67) · M0-1213-AH(bea6b5f8) · M0-1213-B(cb15f51e) · M0-1213-N(5da4c83d) · M0-1214-E(8e61c284) · M0-1216-B(ef36f75e) · M0-1219-BM(88a92f32) · M0-1219-BT(df9c67d8) · M0-1219-BX(8c1c012c) · M0-1219-E(7f307beb) · M1-1211-D(434672dc) · M1-1211-E(9c156cfd) · M1-1211-F(3e681b68) · M1-1211-G(64a8a647) · M1-1211-H(93549865) · M1-1211-J(800c0c20) · M1-1212-A(5fa61549) · M1-1212-B(765a4ae8) · M1-1212-C(91e4e07f) · M1-1212-D(bd15a032) · M1-1212-G(27fcc1bd) · M1-1212-H(c28d3350) · M1-1212-I(6f97691d) · M1-1212-L(acb87bc0) · M1-1212-O(a609ce49) · M1-1212-P(7336b204) · M1-1213-A(bf44a35f) · M1-1213-AA(75c51182) · M1-1213-AB(273d7c7b) · M1-1213-AJ(d4f8786f) · M1-1213-AL(fa9cdf54) · M1-1213-F(6e67fc16) · M1-1213-M(8e0ea079) · M1-1213-P(c90f6152) · M1-1213-Y(7940d2e0) · M1-1213-Z(d9e59fff) · M1-1214-B(df19f0dd) · M1-1216-C(3830763b) · M1-1217-AB(9ab627b7) · M1-1217-C(e3ec6119) · M1-1217-I(61b73324) · M1-1217-M(fa2ccaab) · M1-1217-T(02b470aa) · M1-1217-TA(c0dcd061) · M1-1217-UA(c7570e3c) · M1-1218-D(99a0a783) · M1-1219-A(d17b7789) · M1-1219-BI(08c665ac) · M1-1222-B(88ae2c92) · M2-1211-E(f462caaf) · M2-1211-F(e222fdd4) · M2-1211-G(f4866a2d) · M2-1212-A(6ee8da34) · M2-1212-C(4a2070db) · M2-1212-D(8bf57719) · M2-1212-E(3a4db253) · M2-1212-F(147ea618) · M2-1212-G(ca399715) · M2-1212-I(75f928a0) · M2-1213-AA(a020d33d) · M2-1213-AC(2a2648d5) · M2-1213-AE(808a9d4c) · M2-1213-AH(da2257d5) · M2-1213-AJ(69080761) · M2-1213-R(30b808f4) · M2-1216-B(7b18d4f2) · M2-1217-A-b(091ec533) · M2-1217-A-c(814b48ee) · M2-1217-AF(b83c2f67) · M2-1217-AH(890bc89b) · M2-1217-AI(0ed0afa2) · M2-1217-AL(5073f65f) · M2-1217-C(e7d61d61) · M2-1217-H(a8a95456) · M2-1217-I(df8ef560) · M2-1217-K(af1b2efd) · M2-1217-L(2dfb3990) · M2-1217-P(8325e63b) · M2-1217-Q(2f1873fd) · M3-1217-M(781ca5a6) · M3-1217-N(c6d6e6f8) · M3-1217-NA(c7570e3c) · M3-1217-X(72850c12) · M3-1218-B(7efbf999) · M3-1218-D(778b85e3) · M3-1218-G(6fba7428) · M3-1219-A(fc1bbb94) · M3-1219-B(b70c3896) · M3-1219-BP(8c1c012c) · M3-1219-C(2dce6b7d) · M3-1219-CJ(939aede2) · M3-1219-E(f391535a) · R0-1211-C(e222fdd4) · R0-1212-A(f4866a2d) · R0-1212-C(f8bacf14) · R0-1212-E(3a4db253) · R0-1212-J(c28d3350) · R0-1212-M(ac78fb76) · R0-1212-V(c30f446e) · R0-1213-AL(8cc576af) · R0-1213-AQ(7940d2e0) · R0-1213-AT(65c5ff22) · R0-1213-M(6e67fc16) · R0-1213-Z(8e0ea079) · R0-1217-A(3830763b) · R0-1217-AJ(02b470aa) · R0-1217-AL(c0dcd061) · R0-1217-AP(890bc89b) · R0-1217-AR(0ed0afa2) · R0-1217-AU(5073f65f) · R0-1217-D(e7d61d61) · R0-1217-L(1d0a2b8b) · R0-1217-M(948c755c) · R0-1217-NA(d726c8a5) · R0-1217-Q(61b73324) · R0-1217-W(fa2ccaab) · R0-1217-X(2f1873fd) · R0-1218-A(72850c12) · R0-1218-C(7efbf999) · R0-1218-F(778b85e3) · R0-1219-BI(b1cda496) · R0-1219-BY(08c665ac) · R0-1219-E(3ed605c6)
- `~/projects/` 1개: relay-m1-1211(9640ed54)
- `~/projects/storeport-wts/` 74개: M0-1219-AN(c2e0e31d) · M0-1219-AQ(e370f067) · M0-1219-BA(1c65327b) · M0-1219-BB(8aea488a) · M0-1219-CB(d0b23616) · M0-1219-CE(9a73b7a2) · M0-1219-CM(e14a472c) · M0-1219-CU(321054d9) · M0-1219-DC(01d206ca) · M0-1219-DD(a55477ae) · M0-1219-F(579c568e) · M0-1219-I(fb122bd2) · M0-1219-T(701cf040) · M0-1219-V(fb5dc504) · M1-1219-AA(8eb4b107) · M1-1219-AB(44d998de) · M1-1219-AC(8e807f15) · M1-1219-AD(400e706f) · M1-1219-AE(17657e43) · M1-1219-AF(c9b8ef66) · M1-1219-AG(7c6260b5) · M1-1219-AH(0ea7e4b9) · M1-1219-AI(fe18e540) · M1-1219-AM(76fd670b) · M1-1219-AO(712226be) · M1-1219-AQ(438a748a) · M1-1219-AR(774a8fa5) · M1-1219-AS(7bd5467b) · M1-1219-AW(bce277d1) · M1-1219-AX(057a22c4) · M1-1219-BF(cc66f210) · M1-1219-BG(886b99a1) · M1-1219-BS(bcedc42f) · M1-1219-BU(06a23493) · M1-1219-BZ(5c092ad1) · M1-1219-CH(2adcfef2) · M1-1219-CL(db7e4214) · M1-1219-CN(6778c7d7) · M1-1219-CO(75d7ef66) · M1-1219-CS(cf5abcf2) · M1-1219-L(92cf8cc6) · M1-1219-M(084cf2c4) · M1-1219-O(d6415b17) · M1-1219-P(58877c90) · M1-1219-S(5d383022) · M1-1219-T(75dcba76) · M1-1219-V(d84b0c32) · M1-1219-X(f26ef0da) · M1-1219-Z(a2187e9c) · M2-1219-V(52d506c5) · M3-1219-AB(351b2160) · M3-1219-AJ(db25faba) · M3-1219-BB(7a7cf4fc) · M3-1219-BE(72c2ac26) · M3-1219-BH(ca1ccbf6) · M3-1219-BN(0d87b9f4) · M3-1219-BO(f8e831ab) · M3-1219-BT(1082686b) · M3-1219-BV(e109c9c0) · M3-1219-BZ(626e897c) · M3-1219-CI(0a67d333) · M3-1219-CK(b2c25f8a) · M3-1219-G(41b18cc8) · M3-1219-L(73e9e3b1) · M3-1219-U(9b3b166a) · M3-1219-W(4aa142c0) · R0-1219-AB(04432fd0) · R0-1219-AO(9a58aba4) · R0-1219-AP(8ae521e5) · R0-1219-AT(327770fe) · R0-1219-BA(01b3e712) · R0-1219-BP(3bc2e6b3) · R0-1219-CT(1eb3ae81) · R0-1219-CX(c8875c22)

### 남긴 158개 (`relay:` = ~/projects/curiocity-relay-wts · `store:` = ~/projects/storeport-wts · `live:` = ~/curiocity-live/storeport-wts)
- 구운 화면 dist 3개: live:M0-1212-K · live:M2-1217-S · live:M3-1213-J
- 시험 결과 41개: live:M0-1219-AL · live:M0-1219-AR · live:M0-1219-BS · live:M0-1219-CW · live:M1-1219-AU · live:M3-1219-AA · live:M3-1219-Q · relay:M1-1218-E · relay:M2-1213-E · relay:M2-1219-AW · relay:M3-1212-B · relay:M3-1212-F · relay:M3-1212-G · relay:M3-1213-C · relay:M3-1213-E · relay:M3-1213-T · store:M0-1219-AM · store:M0-1219-BE · store:M0-1219-BF · store:M0-1219-CG · store:M0-1219-CY · store:M0-1219-DA · store:M0-1219-DB · store:M0-1219-X · store:M1-1219-BA · store:M1-1219-BH · store:M1-1219-CC · store:M1-1219-CU · store:M1-1219-CV · store:M1-1219-CW · store:M3-1219-AK · store:M3-1219-AO · store:M3-1219-BI · store:M3-1219-F · store:M3-1219-M · store:M3-1219-P · store:M3-1219-T · store:M3-1219-V · store:M3-1219-Y · store:R0-1219-BD · store:R0-1219-BO
- PR 열림 2개: live:M0-1219-Z · relay:M3-1219-K
- 설계심 승인 대본 95개: relay:M0-1213-AA · relay:M0-1213-W · relay:M0-1213-X · relay:M0-1214-D · relay:M0-1214-F · relay:M0-1214-G · relay:M0-1214-K · relay:M0-1214-M · relay:M0-1219-AX · relay:M0-1219-BC · relay:M0-1219-BH · relay:M0-1219-BI · relay:M0-1219-CD · relay:M1-1213-AE · relay:M1-1213-AK · relay:M1-1213-L · relay:M1-1214-G · relay:M1-1214-H · relay:M1-1214-I · relay:M1-1214-L · relay:M1-1218-B · relay:M1-1218-G · relay:M1-1219-AY · relay:M1-1219-BC · relay:M1-1219-BD · relay:M1-1219-BE · relay:M1-1219-BF · relay:M1-1219-BM · relay:M1-1219-BO · relay:M1-1219-BP · relay:M1-1219-BR · relay:M1-1219-BT · relay:M2-1212-B · relay:M2-1213-AD · relay:M2-1213-AM · relay:M2-1213-B · relay:M2-1214-B · relay:M2-1214-E · relay:M2-1214-H · relay:M2-1214-I · relay:M2-1217-AM · relay:M2-1217-G · relay:M2-1217-J · relay:M2-1218-A · relay:M2-1218-C · relay:M2-1218-F · relay:M2-1219-AF · relay:M2-1219-AK · relay:M2-1219-AL · relay:M2-1219-BG · relay:M2-1219-BH · relay:M2-1219-DB · relay:M2-1219-DC · relay:M2-1219-DD · relay:M3-1212-C · relay:M3-1212-E · relay:M3-1213-V · relay:M3-1213-X · relay:M3-1213-Y · relay:M3-1213-Z · relay:M3-1214-A · relay:M3-1214-K · relay:M3-1214-L · relay:M3-1216-B · relay:M3-1217-R · relay:M3-1218-C · relay:M3-1218-E · relay:M3-1219-AD · relay:M3-1219-AF · relay:M3-1219-AH · relay:M3-1219-AI · relay:M3-1219-AV · relay:M3-1219-BK · relay:M3-1219-BM · relay:R0-1212-G · relay:R0-1212-I · relay:R0-1212-N · relay:R0-1212-Q · relay:R0-1214-B · relay:R0-1214-E · relay:R0-1214-F · relay:R0-1217-AN · relay:R0-1217-AQA · relay:R0-1217-J · relay:R0-1218-B · relay:R0-1219-AS · relay:R0-1219-AU · relay:R0-1219-AV · relay:R0-1219-BU · relay:R0-1219-BX · relay:R0-1219-BZ · relay:R0-1219-CN · relay:R0-1219-CP · relay:R0-1219-CV · relay:R0-1219-CY
- .cache 기록 12개: relay:M1-1211-I · relay:M1-1212-E · relay:M1-1215-A · relay:M1-1217-F · relay:M1-1219-D · relay:M1-1219-E · relay:M1-1219-F · relay:M1-1221-A · relay:M2-1213-AB · relay:M2-1213-U · relay:M2-1213-V · relay:M2-1213-W
- 부품을 빌려줌 4개: relay:M2-1213-AK · relay:M2-1213-AO · relay:M2-1213-S · relay:M3-1213-G
- 그 밖 1개: ~/projects/pos-M3-1220-A
