M1-1219-DZ · Zwift 자료 3.3GB 지움 · 여유 2.1GB → 5.5GB

## 쉬운 말 결론
1. Zwift 가 내려받아 둔 지도 · 그림 · 소리와 옛 설치 파일을 지웠고, Air 여유가 3.3GB 늘었다.
2. 지운 것 중에 운동 기록이나 직접 만든 운동은 없었다. 지우기 전에 파일을 Zwift 의 배포 목록과 이름으로 맞춰 봤다.
3. 이 맥의 응용 프로그램 폴더에는 Zwift 앱이 없다. 다시 타려면 Zwift 를 새로 설치해야 한다(자료는 그때 다시 받을 것으로 보임 · 미검증).

## 찾은 폴더
- `/Users/kyu.lee/Library/Application Support/Zwift` · 3,532MB (EJ 가 잰 3.4GB 와 같음) · 가장 최근에 쓴 파일 2022-07-17 20:54
- 큰 것: `data` 2,954MB(그중 Environment 2,041MB), `assets` 454MB
- EJ 표의 "07-17" 은 연도가 빠져 있었다. 실제는 **2022**-07-17 이다.

## 지우기 전 확인
| 확인 | 결과 |
|---|---|
| Zwift 프로세스 (`pgrep -if zwift`) | 0개 |
| 그 폴더 파일을 연 프로세스 (`lsof +D`) | 0개 |
| 진짜 폴더인가 (`-L` · `realpath`) | Zwift · `data` · `assets` 모두 진짜 폴더 · 안에 링크 0개 |
| 배포 목록(manifest)과 이름 비교 | 파일 12,241개 중 12,237개가 목록에 있음. 없는 4개는 최상위 버전 · 목록 파일(xml 3 · txt 1)이고 남겼다 |
| `.fit` · `.zwo` · Activities | 0개 |

## 지운 것 (절대 경로를 하나씩)
- `/Users/kyu.lee/Library/Application Support/Zwift/data` (아래 남긴 것 제외)
- `/Users/kyu.lee/Library/Application Support/Zwift/assets` (아래 남긴 것 제외)
- `/Users/kyu.lee/Library/Application Support/Zwift/ZwiftInstaller.pkg` · 3.8MB
- `/Users/kyu.lee/Library/Application Support/Zwift/ZwiftSetup.exe` · 19.7MB

## 남긴 것 (106MB · 파일 31개)
- 운동 기록 0개 · 직접 만든 운동 0개 · 스크린샷 0개(그림 파일은 모두 배포 목록에 있는 앱 그림).
- `data/Workouts` 3개, `assets/Workouts` 1개(3.8MB), `data/configs` 6개. 전부 앱 기본 파일이지만 지시대로 남겼다.
- 같은 폴더의 실행 파일(`ZwiftApp` · `ZwiftAppMetal` 등)과 라이브러리.
- 설정 `ZwiftApp.plist` · `com.zwift.ZwiftLauncher.plist` (`~/Library/Preferences`).

## 전후 여유 (`df -k /System/Volumes/Data`)
- 전 2,253,908KB(2.1GB) → 후 5,767,728KB(5.5GB) · +3.35GB
- 폴더 3,532MB → 106MB (3,426MB 줄어듦). R0-1219-GB 가 같은 때 돌 수 있지만, 늘어난 여유와 폴더가 줄어든 크기가 맞는다.
- 지우기 명령 묶음은 `set -e` 로 돌렸고 끝까지 갔다. 2026-12-25 13:43 KST.

## 스스로 깨뜨려 보기
- 운동 기록이나 직접 만든 것을 지움 → 아니다. 이름 비교에서 배포 목록 밖 파일은 4개뿐이고 모두 남겼다. 비교는 경로 이름으로만 했고 내용(체크섬)은 비교하지 않았다(미검증).
- Zwift 가 아닌 폴더를 지움 → 아니다. 지운 경로 4개가 모두 위 Zwift 폴더 안이고, 링크가 아님을 직전에 확인했다.

## 선택지
- A) Zwift 폴더 통째로 / B) 내려받은 자료와 설치 파일만.
- 채택 B.
- 이유: 앱 자체와 설정은 남기라는 지시가 있고, 차이는 106MB 뿐이다.

## 다음 일감으로
- 🔴 운동 기록이 보통 있는 `~/Documents/Zwift` 는 이 맥에 없다. 옛 기록이 `~/iCloud Drive (Archive)` 안에 있을 수 있다(범위 밖이라 열지 않음 · 미검증). 그 폴더를 지우기 전에 Zwift 폴더가 있는지 먼저 봐야 한다.

## 기타
- 범용 5항: 코드 0줄 · PR 없음이라 해당 없음.
- iCloud · WebEx · 시험 DB · 워크트리 · 설계심은 손대지 않았다.
- 이연 순증감: +1 (새로 미룬 것 1 − 끝낸 것 0)
