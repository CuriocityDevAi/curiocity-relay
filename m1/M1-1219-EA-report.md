M1-1219-EA · WebEx 자료 0.5GB 지움 · 여유 5.5GB → 6.0GB

## 쉬운 말 결론
1. WebEx 가 2021년에 내려받아 둔 회의 프로그램 옛 버전 2개와 실행 도우미, 로그를 지웠고 Air 여유가 0.5GB 늘었다.
2. 지운 폴더 안에 회의 녹화나 받은 파일은 없었다. 로그인 · 설정 파일은 남겼다.
3. 다시 WebEx 회의에 들어가려면 회의 프로그램을 새로 받아야 한다(그때 받아질 것으로 보임 · 미검증).

## 찾은 폴더
| 폴더 | 크기 | 가장 최근에 쓴 때 |
|---|---|---|
| `/Users/kyu.lee/Library/Application Support/WebEx Folder` | 413MB (EJ 가 잰 0.4GB 와 같음) | 2021-05-19 17:07 |
| `/Users/kyu.lee/Library/Logs/Webex Meetings` | 90MB | 2021-05-19 17:07 |
| `/Users/kyu.lee/Library/Logs/webexmta` | 12MB | 2021-05-19 17:07 |

- 큰 것: `EC_41.5.4.6` 205MB, `EC_41.4.4.10` 198MB, `Add-ons` 10MB.
- EJ 표의 "05-19" 는 연도가 빠져 있었다. 실제는 **2021**-05-19 이다.
- EJ 의 0.4GB 는 첫 폴더다. 로그 0.1GB 는 거기에 더해진 것이고, [REQ] 3 에 "로그"가 있어 같이 지웠다.

## 지우기 전 확인
| 확인 | 결과 |
|---|---|
| WebEx · Cisco 프로세스 (`pgrep -ifl`) | 0개 |
| 세 폴더의 파일을 연 프로세스 (`lsof +D`) | 0개 |
| 진짜 폴더인가 (`-L` · `realpath`) | 지운 5개 모두 진짜 폴더. 앱 안의 링크 중 절대 경로로 밖을 가리키는 것 0개 |
| 누가 만든 것인가 (`codesign -dv`) | 앱 3개의 서명 팀이 모두 `DE8Y96K9QP`, 이름은 `com.webex.eventcenter` 2개와 `Cisco WebEx Start` |
| 녹화 · 받은 파일 (세 폴더와 `Webex Meetings` 설정 폴더 · arf · wrf · mp4 · mov · m4a · wav · 문서) | 0개. 걸린 txt 8개는 앱 설명서 6개와 빈 로그 파일 2개 |
| `webexmta` 의 zip 2개 | 목록 앞부분만 봄. 로그 · 설정 사본 · 시스템 정보였다. 뒤쪽 목록은 안 봄(미검증) |

## 지운 것 (절대 경로를 하나씩 · 종료 코드 모두 0)
- `/Users/kyu.lee/Library/Application Support/WebEx Folder/EC_41.4.4.10/Event Center.app`
- `/Users/kyu.lee/Library/Application Support/WebEx Folder/EC_41.5.4.6/Event Center.app`
- `/Users/kyu.lee/Library/Application Support/WebEx Folder/Add-ons/Cisco WebEx Start.app`
- `/Users/kyu.lee/Library/Logs/Webex Meetings`
- `/Users/kyu.lee/Library/Logs/webexmta`

## 남긴 것
- 회의 녹화 0개 · 받은 파일 0개(0MB). `Downloads` · `Documents` · `Desktop` · `Movies` 도 4단계 깊이까지 `.arf` · `.wrf` · 이름에 webex 가 든 파일을 찾았고 0개였다. 더 깊은 곳과 iCloud 는 보지 않았다(미검증).
- `WebEx Folder` 의 창 위치 · 버전 plist 4개.
- `~/Library/Application Support/Webex Meetings` 7개 파일 · 56KB (설정과 `CiscoMeetings.db`).
- `~/Library/Preferences` 의 WebEx 설정 3개.
- `~/Library/Containers` 의 WebEx 폴더 2개(0.3MB)와 `Group Containers` 1개. Group Containers 안은 읽기가 막혀 내용을 못 봤다(미검증).
- `/Applications` 바로 아래에는 이름에 WebEx 가 든 앱이 원래 없었다.

## 전후 여유 (`df -k /System/Volumes/Data`)
- 전 5,808,932KB → 후 6,342,624KB · +533,692KB(0.51GB)
- 지운 폴더의 크기 합은 약 526,700KB 로 늘어난 여유와 거의 맞는다. 차이 약 7MB 는 같은 때 도는 다른 일의 영향일 수 있다.
- 2026-12-25 13:47 KST, 약 4초 걸림.

## 스스로 깨뜨려 보기
- 회의 녹화나 받은 파일을 지움 → 아니다. 지우기 전 확장자로 찾아 0개였다. 회의 로그(`.wbt`)는 녹화가 아니라 로그로 보고 지웠다(이름과 폴더로 판단 · 내용은 열지 않음).
- WebEx 가 아닌 폴더를 지움 → 아니다. 5개 경로가 모두 WebEx 이름의 폴더 안이고, 지우기 직전에 링크가 아님을 다시 봤다.

## 선택지
- A) `WebEx Folder` 를 통째로 / B) 그 안의 앱 3개와 로그 폴더만.
- 채택 B.
- 이유: 설정을 남기라는 지시가 있고, 남는 크기는 몇 KB 뿐이다.

## 다음 일감으로
- 없음.

## 기타
- 범용 5항: 코드 0줄 · PR 없음이라 해당 없음.
- 고정 머리의 "새 가지 · PR 하나 · 중간 push" 는 [REQ] 의 "새 워크트리 없음 · 코드 0줄 · PR 없음"을 따라 하지 않았다.
- iCloud Drive (Archive) · 시험 DB · 워크트리 · 설계심은 손대지 않았다.
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
