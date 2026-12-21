exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M3-1219-CA','storeport','Wing','🔴 **Kyu 12-21 15:08 JST "조작감 … 이건 꼭 고쳐야 하거든."** · R0-1219-DR #721 **blocker 1**: 담기를 빠르게 두 번 누르면 2개가 담김(main 은 1개)','#721 사진 줄이기 · 담기 서버 호출(리뷰가 나머지 맞다고 함).','`r0/R0-1219-DR-report.md` · PR #721 리뷰',
'#721 담기 두 번 → 1개','손님이 담기를 두 번 누르면 원치 않게 2개가 담긴다. 속도를 올리다 생긴 문제.',
'1. `apps/wing/src/modules/products/components/product-actions/index.tsx` 111 · 276줄: `const busy = isAdding || settling || held !== null`(리뷰가 넣어 보고 확인한 줄).\n2. 빠르게 두 번 누름 → 1개 시험.\n- 🔴 10분에 push · `--no-verify` 금지.',
'- PR 본문에 두 번 누름 전/후.','그 파일과 그 시험만.','M3-1219-CA · #721 · head <sha> · 두 번 누름 1개 · CI',
['담는 중 표시가 너무 오래 남지 않는지'],branch='기존 가지 `M3-1219-BZ`(PR #721)에 커밋을 더한다 · 새 PR 금지')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #720(Wing 반응 1) · 큐 M3-1219-CA(#721 담기 두 번)','이건 꼭 고쳐야 하거든.')
hand([(r'^- M3: .*$','- M3: BZ #721 CHANGES → 큐 **CA(담기 두 번 → 1개)**'),(r'^- R0: .*$','- R0: DR #721 CHANGES → 쉼'),(r'\*\*#712\(T1\)\*\*','**#712(T1)** · **#720(Wing 반응 1)**'),(r'M3-1219-CA · R0','M3-1219-CB · R0')])
