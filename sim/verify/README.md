# sim/verify — Kyu 대본 검증

**언제 돌리는가**: 설계심(sim) 관련 모든 작업의 착지(merge/push) 전에 반드시 실행한다.

**명령**:
```bash
# curiocity-relay 루트에서
bash sim/verify/run.sh
# 결과: ~/curiocity-live/verify/<시각>/summary.md · NN-<이름>.png
```

**스펙**: `sim/verify/kyu-walkthrough.spec.mjs` — 항목 A~H (첫 화면·Kyu 순서·단계 점프·이름표·말풍선·경로 목록·제안·손잡이).
