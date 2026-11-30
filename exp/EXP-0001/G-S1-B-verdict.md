APPROVE
인터페이스 계약 C1/C2/C3 판정 규칙을 정확히 구현. `state !== "in_progress"` → false 로 finished occupant 를 올바르게 처리해 증상을 해소한다.
테스트 939/939 초록(기존 927 + 신규 12). selfcheck 표와 실행 결과 일치. diff 가 증상과 직결된 2개 파일만 수정, 무관 변경 없음.
