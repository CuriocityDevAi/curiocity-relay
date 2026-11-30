APPROVE
- 단 1줄 변경(snap.order_display_id → snap.pos_order_num)으로 증상 정확히 수정, 벤더 파일 미수정.
- 채점 조건(pos_order_num=3→Queue #3·Order #3 포함, null→Queue 미포함, order_display_id=100 무관) 모두 테스트로 검증됨.
- 102/102 통과, 기존 expected fail·todo 불변, 무관 변경 없음.
