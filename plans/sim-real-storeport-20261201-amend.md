# 수정: plans/sim-real-storeport-20261201.md (오케 · Kyu 16:35 승인)

본 계획서와 이 파일이 다르면 **이 파일이 우선**.

## Kyu 답 (16:35 "응 그래 최대 3개까지 하자")
- §8-1 콜드 부팅 1분30초~2분 → **기다리기(권장안)** · 상시 기동 데몬 안 함 (Kyu 가 바꾸자고 하면 변경)
- §8-2 동시 제안 → **최대 3개**
- §8-3 PAT → 아래 수정 ⑤로 질문 자체 소멸

## 오케 수정 5곳
1. **§4-C 즉시 처리(로컬 큐 drop) 삭제** — Kyu 16:27 "그냥 정확도 우선/ 전부 오케 경유로 하자 … 갑자기 오케를 빼고 작업하면 그 판에서 예외가 생기는것이거든. 난 그게 싫어." → 설계심은 `curiocity-sim-channel` 에만 올림. relay `queue/` 에 아무것도 넣지 않음. 오케가 채널을 읽고 원장 대조 후 허브에 발부. §2-B nightly 실패도 `incidents/` 기록까지만 (러너 큐 drop 삭제) — 오케가 읽음.
2. **§2-B 통과 기준 "✓32 임계값" 삭제 → 36/36 전부** — 🔴 회귀 금지(Kyu 13:41). R-STRP-2 에서 진짜 서버 기준 기대값을 새로 기록(가짜가 틀렸던 D1~D12 자리만 갱신 · 각 갱신에 근거 줄)하고 그 뒤로는 전부 ✓ 아니면 실패.
3. **§2-B "Ubuntu runner"(GitHub 클라우드) → 집 iMac self-hosted 러너** — Kyu 11-26 "GitHub 클라우드 사용 0". 워크플로는 **storeport 저장소**에 둠(storeport main push · PR 에서 돌아야 하므로) · relay 의 sim 을 체크아웃해서 사용 · 라벨은 기존 heavy 러너.
4. **§3-C 결과 아티팩트 복원** — Kyu 15:57-3 "아티팩트 = 결과 보기 전용" 유지. 아티팩트는 claude.ai GitHub 커넥터(mcp 기능)로 `curiocity-sim-channel` 을 읽고, [승인]을 `approvals/` 에 쓴다. 머지는 오케가 승인 기록을 읽고 원장 대조 후 (R0 APPROVE + CI 초록).
5. **§4-B PAT 삭제** — 설계심 서버는 Mac 의 기존 git 로그인으로 `~/projects/curiocity-sim-channel` 로컬 clone 에 커밋·push. 새 토큰 없음. push 실패 시 로컬 보관 + 재시도(보존 목록 14).

## 라운드 순서 (변경 없음 · 담당만 확인)
R-STRP-1(M0) · R-STRP-3(M2, 병렬) → R-STRP-2(M3) → (R3 · R-STRP-4) → R4 → R5 → R-STRP-5 → R6 → R-STRP-6 → R7 → R-STRP-7
