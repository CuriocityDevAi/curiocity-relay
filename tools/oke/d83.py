exec(open('/home/claude/oke/lib.py').read())
import subprocess
assert not os.path.exists('status/claims/R0-1219-CL.json')
os.remove('queue/r0/R0-1219-CL.md')
f='queue/r0/R0-1219-CM.md'; s=open(f).read()
a='2. #685 의 고친 줄(취소 실패 글이 단추 묶음 안)이 이 가지에도 살아 있는지.'; assert a in s
s=s.replace(a,'2. 🔴 **#685(디자인 2나)는 따로 머지하지 않고 이 PR 에 품는다**(무거운 검사를 한 번만). 네 R0-1219-CE 의 blocker 1 — 취소 실패 글이 375×667 · 375×553 · 320×568 두 언어에서 보이는지 여기서 다시 본다.')
open(f,'w').write(s)
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#685 를 #692 에 품음(R0-1219-CL 거둠 · CM 이 같이 봄)','나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고')
hand([(r'\*\*CL\(#685 좁은 재확인 fdf59b96\)\*\* → \*\*CM\(#692 리뷰\)\*\*','**CM(#692 리뷰 · #685 를 품음)**'),
(r'^- M2: .*$','- M2: BK 마무리(넓은 화면 나 · storeport #692) → BM(storeport #690 리뷰) → **BN(W1 #691 리뷰)** → **BO(W3 · #692 + #691 위에서)** → BP(relay #395 리뷰)\n- 🔴 **#692 가 #685 를 품는다**: M2 가 끝나면 오케가 main(50931be) 과 `fdf59b96`(취소 글 한 줄)을 합쳐 `tp.sh` 로 올린다. 부딪힐 곳 = `e2e/wide.spec.ts`(BK 것) · `e2e/bag.spec.ts`(main 것). 머지 뒤 #685 닫기.')])
