# 수거 안 된 리포트 (2026-11-30 · 러너 v8.4 거짓 busy)

세 허브가 일을 끝내고 REPORT_PATH 에 리포트를 썼지만, 러너가 세션을 "작업 중"으로 오판해 relay 로 수거하지 않았다(16:51 Kyu "모든허브가 놀고있어" → 오케가 ~/.hub-runner 직접 확인 → Kyu /exit). 수정 일감 = M3-1130-W. 원문은 Kyu Mac `~/.hub-runner/reports/<hub>/<ID>/report.md`.

| ID | 첫 줄 | 비고 |
|---|---|---|
| M1-1130-X | bridge 완료 · 실제 POS 시험 ①통과(intercept 직접 검증) ②통과 ③통과 ④통과 · data-testid DOM 노출 됨 | 코드가 브랜치 `M1-1130-X` 에 push 됨 → 오케가 relay PR #100 으로 main 수거. 다음: 운영 주소 고정(api.meros.id)·로그인 화면 → M1-1130-Y |
| M2-1130-U | 코어 서버 완료 · 손님 화면 경로 7/7 · 저장·복원 통과 · 설계서 칸 대조 5칸 중 5 일치 · 공식 명칭 54개(testID 없음 5) · 테스트 16/16 | 스냅샷 도우미 서명 `(store, now, …)` 이 CONTRACT §4 와 다름 → M2-1130-V 에서 맞춤. 기기 크기 POS 1194×834(추정) · CD 820×1180(useLayout.ts:17) |
| M3-1130-V | EXP-0001 B G-S3 · 브랜치 exp/EXP-0001/B/G-S3 · 커밋 007a539d · 바꾼 파일 1개 · 직접 쓴 테스트 8건 초록 · 기존 테스트 51/53 · 걸린 시간 약 25분 | tenders/route.ts 두 upsertSnapshotForRegister 호출에 stock_location_id+pgConnection 전달. 판정·채점 대기(판정 가능 허브 = M2) |
