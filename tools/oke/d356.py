exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 🔴 Air 부하가 높다: 시험은 한 번에 하나만(`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`) · 관련 시험만 · **상시 설계심은 켜고 끄지 않는다**(시험 서버는 빈 포트에 따로) · 남의 프로세스는 끄지 않고 네가 켠 것만 끈다 · 진짜 AI · 진짜 WhatsApp · 진짜 결제 0.\n- `check:pr` 는 돌리지 않고 관련 시험 + 타입 검사 + lint 뒤 push(전체는 CI). 첫 push 30분 안. 계획서 표는 고치지 않는다.\n- 🔴 relay 는 공개 저장소다: 구멍을 뚫는 법은 storeport PR 에만.\n'
YES='🔴 **Kyu 12-25 22:22 KST "너가 권장한거 전부 YES"** · 계획서 일감 '
ME2=ME
F='6a5217795871615e59eb082601c5074ce73a9633'
BASE='\n- 🔴 바탕 = `origin/OKE-1226-G-bundle`(지금까지 만든 것이 모두 든 묶음). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
K7='🔴🔴 **Kyu 12-26 07:03 KST "결제를 하고 나면 … 감사합니다. xx 내용으로 주문이 완료되었습니다. … 그 다음메세지로, 주문 상세내역 보기, 물품 준비상태 보기 버튼이 있어서, 고객이 원할때마다 언제든 클릭을 하면 상태를 알려줄 수 있도록"**'
IN='0. 이 PR 은 이미 묶음 #888 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 25분 안에 판정부터.\n'
BAR='- **판정의 자**: 막는 것 = main 보다 나빠진 것 · 돈이 틀림 · 손님이 풀 길 없이 갇힘 · 안전. 자세한 것과 글의 보기는 storeport PR 에만 적는다.\n'
rv('M1-1219-GT','storeport','운영',890,'OKE-1226-G-next','f683f11484a629d19944eadb1e374e60ff30f442','오케 · M0-1219-GB',YES+'**네 #890 막는 것만 좁게** · storeport PR **#890**','"끄기를 해도 길이 열려 있음"','도구 · 문서','#890','이 줄만 보면 묶음 #888 이 main 으로 간다. **15분 안에.**','- **판정의 자**: main 보다 나빠진 것만 막는다. 자세한 것은 storeport PR 에만.\n1. 오케가 네 두 줄과 nit 2 · 4 의 문서 줄, 언어 설정을 바꾼 시험 하나를 G-next `f683f11484a629d19944eadb1e374e60ff30f442` 에 넣었다. **이 맥에서** 그 시험을 돌려 본다(리눅스에서는 원래도 안 드러난다).\n2. 나머지 nit 는 세지 않는다.\n'+ME+RT,'운영.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#888 마지막 좁은 리뷰 M1-1219-GT','응')
hand([(r'^- M1: .*$','- M1: **GT(#890 좁은 리뷰)**'),(r'^- R0: .*$','- R0: 쉼(IP #889 APPROVE)'),(r'다음 ID: .*$','다음 ID: M0-1219-GC · M1-1219-GU · M2-1219-GK · M3-1219-CM · R0-1219-IQ')])
