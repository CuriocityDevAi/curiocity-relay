M2-1219-O · storeport #638 APPROVE · blocker 0 nit 7 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 04432fd026f2b4d7b549a18821527ee4b2af4499

**쉬운 말 결론**
1. 정말 막는다. 막이를 8가지로 고장 내 보니 Chatwoot 이 한 번도 안 떴다. 제대로 띄운 동안 바깥으로 나간 연결은 0 이었다.
2. 안전하다. 녹화 자료 18개에 진짜 열쇠 · 이름 · 번호가 없고, 지운 뒤 프로세스 · 포트 · 작업 폴더가 0 이다.
3. CI 의 `heavy-mac-pos` · `heavy-mac-cd` 결과가 나오면 머지해도 된다(04:57 WIB 에 아직 없음). PR 은 Google 에 묻는 일을 끌 수 없다고 했지만 끄는 설정을 찾았다. 다음 일감에서 한 줄 넣으면 된다.

Kyu 확인 항목: 화면 변화 없음.

리뷰 주소(`storeport/pull/638` 확인함): https://github.com/CuriocityDevAi/storeport/pull/638#pullrequestreview-6426643240
PR 을 올린 계정과 같아 승인이 막혀서 COMMENT 리뷰로 올렸고, 첫 줄은 `판정: APPROVE` 다.

## 1. 막이

| 고장 낸 것 | 결과 (모두 rc 1 · 남은 포트 0 · 프로세스 0) |
| --- | --- |
| 막이 통째로 끔 | 안 뜸 |
| UDP 만 열림 | 안 뜸 |
| 막이 파일 없음 | 안 뜸 |
| `sandbox-exec` 빼고 실행 | 안 뜸 |
| 기록 프록시가 죽음 | 안 뜸 |
| 프록시가 허락함 | 안 뜸 |
| `enterprise/` 있음 | 안 뜸 |
| `LICENSE` 없음 | 안 뜸 |

- 고장 시험은 복사본에서 했고, 시험 주소를 문서용 주소로 바꿔 진짜 바깥에 닿지 않게 했다.
- 막이 안에서 TCP · UDP · 멀티캐스트 · ICMP · 이름 찾기 · curl · nscurl 로 나가 봤고 전부 막혔다.
- 따로 만든 감시기로 프로세스와 그 자식 전부(최대 22개)를 206번 봤다. 바깥 연결 0.
- `count.sh`: 나간 연결 0 · 막힌 시도 적어도 2(Postgres 1 · Google 그림 찾기의 이름 조회 1).

## 2. 녹화 자료 18개

비밀 · 실제 이름 · 번호 0. 다시 녹화해도 파일 18개와 칸 모양이 같고, 새 열쇠가 남은 곳도 0.

글 자료 7개를 `careagent-contracts` 의 메시지 틀에 넣어 봤다. 그대로는 7개 모두 거절되고, 번호를 글자로 바꾸고 아래처럼 채우면 7개 모두 통과한다.

| 칸 | Chatwoot | 우리 틀 | 잇는 일감에서 할 일 |
| --- | --- | --- | --- |
| 대화 · 글 · 보낸 사람 번호 | 숫자 | 글자 | 글자로 바꾸기 |
| 앱 이름 | 없음(계정 · 받은함 번호만) | `app_id` 필수 | 번호와 앱을 잇는 표 |
| 보낸 쪽 | `incoming`/`outgoing` + `sender.type` | customer · staff · bot | 둘을 합쳐 정하기 |
| 신원 확인 | `hmac_verified: false` | `verified_by` | 웹은 `none` 으로 |
| 내부 메모 | `private: true` | 칸 없음 | 틀에 넣기 전에 거르기 |
| 대화 상태 | pending · open · resolved | 4가지 | `open` 만으로는 사람 기다림과 사람 담당을 못 가린다. 두뇌의 상태를 쓴다 |
| 상태를 바꾼 사람 | 없음(04 · 05 · 08 · 11) | 필수 | 직원인지 봇인지 따로 알아내기 |

## 3. 로고 · 사용권
`check-branding.sh` 8/8(rc 0). 유료 폴더 `enterprise/` 0, `LICENSE` 있음. 이름에 enterprise 가 든 하위 폴더 2개(`app/javascript/dashboard/api/enterprise` · `spec/models/enterprise`)는 남는데, `LICENSE` 문구로는 유료 폴더가 아니라 MIT 쪽이다.

## 4. 끄기 · 지우기
- `stop.sh` 뒤, 그리고 떠 있는 채로 `destroy.sh` 를 돌린 뒤 프로세스 · 포트 · `CW_HOME` 0.
- 상시 Postgres(5432)는 같은 프로세스 그대로다. 방화벽을 건드리는 명령은 스크립트에 없다.
- 예외: micromamba 가 홈 폴더에 빈 폴더 `~/.mamba` 와 경로 한 줄짜리 파일을 남긴다. 실행 파일도 자료도 아니라 blocker 가 아닌 nit 로 봤다.

## 5. 실제 서버에서 손님 이메일로 바깥에 묻는 일 막기 (의견)
1. 먼저 설정으로 끈다. `DISABLE_GRAVATAR=true` 에 더해 새 계정마다 `companies` 기능을 끈다. 켠 채로 만든 손님은 Google 조회 1건, 끄고 만든 손님은 0건이었다.
2. 그다음 서버에서 막는다. Chatwoot 을 바깥 길이 없는 내부망에 두고 Meta 처럼 허락한 주소만 열어 준다. 사진 찾기는 프록시 설정을 무시하므로 프록시만으로는 부족하고, 이름 찾기도 막아야 한다.
3. 판을 올릴 때마다 가짜 이메일 손님을 하나 만들어 gravatar · google 시도가 0 인지 자동으로 본다.

## Nit (머지를 막지 않음)
1. `setup.rb` 에서 `companies` 기능을 끄고 "끄는 설정이 없다"는 설명을 고친다.
2. Sidekiq 상태 확인 포트 7433 이 모든 주소에 열린다. 같은 와이파이에서 닿을 수 있으니 `SIDEKIQ_ALIVE_HOST=127.0.0.1` 로 좁힌다.
3. `start.sh` 를 준비 중에 `kill -TERM` 하면 프록시 · Postgres · Redis 가 남는다. `stop.sh` 로 치워진다. Ctrl-C 는 괜찮다.
4. `prove.sh` 는 막이가 고장 나 있으면 진짜 `1.1.1.1` 로 나가고 `graph.facebook.com` 을 조회한다. IP 는 문서용 주소로 바꾸는 편이 낫다.
5. `destroy.sh` 뒤 홈 폴더에 남는 micromamba 흔적(위 4절).
6. `api/06-wrong-token` 의 틀린 열쇠가 맞는 열쇠와 같은 가짜 값이다.
7. 자료 06 의 "open 이면 봇은 조용"은 contracts 의 사람 기다림(쉬운 질문은 봇이 답함)과 다르다.

## 돌린 것
```
install.sh                                  rc 0 (4분 32초)
start.sh (원본)                             rc 0, 막이 시험 6/6
start.sh (고장 낸 복사본 8가지)             모두 rc 1
record.sh                                   rc 0, 웹훅 11 · API 7
check-branding.sh                           rc 0, 8/8
egress/count.sh                             rc 0, 나간 연결 0
stop.sh / destroy.sh                        rc 0 / rc 0
node --test infra/careagent-chatwoot/tests/ 6 통과 · 0 실패
pnpm --filter @storeport/careagent-contracts test   rc 0, 111 통과
scripts/naming-check.sh                     통과
```
- CI: check · markers-and-forbidden · changes-filter · route 초록. heavy-cloud 는 건너뜀.
- 진짜 결제 · 메시지 · LLM 호출 0. 바깥 통신은 설치 때 내려받기와 GitHub 뿐이다.
- 커밋된 비밀값 0(커밋 4개를 열쇠 꼴로 훑음).
- 범용 5항은 시뮬레이터 어댑터 규칙이라 해당이 없다.
- 코드 수정 · 커밋 없음. 리뷰용 워크트리는 지웠다. 작은 기록 파일은 세션 임시 폴더에 남아 있다.

## 미검증
- 이름 찾기만 열린 막이를 `prove.sh` 가 잡는지(확인하려면 진짜 조회가 나간다).
- CI 의 `heavy-mac-pos` · `heavy-mac-cd`, 리눅스, 진짜 휴대폰 알림, WhatsApp 채널.

이연 순증감: **+6** (새로 미룬 것 6 = nit 2~7 − 끝낸 것 0). nit 1 은 R0 가 이미 센 "Google 그림 찾기 끄기"와 같은 일이라 세지 않았다.
