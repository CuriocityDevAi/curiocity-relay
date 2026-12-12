# 허브별 포트 배정표 (M1-1207-A)

relay 설계심(sim) 포트 배정. 허브끼리 충돌 없이 병렬 실행할 수 있도록 슬롯을 고정한다.

| 허브 | SIM_SP_PORT (storeport) | SIM_PORT (설계심 셸) | 비고 |
|------|------------------------|---------------------|------|
| Kyu  | 8094                   | 8095                | Kyu 수동 실행 (`sim-try.sh` 기본값) |
| M0   | 8093                   | 8197                | storeport 백엔드 로직 허브 |
| M1   | 8090                   | 8194                | POS mobile 허브 |
| M2   | 8091                   | 8195                | storeport customer-display 허브 |
| M3   | 8092                   | 8196                | POS checkout/orders 허브 |
| R0   | 8089                   | 8193                | 리뷰 허브 |
| 상시 A (Air) | 8094            | 8095                | 설계심 상시 슬롯 A (`sim-always-on.sh` · M2-1211-F) · Air 한정 |
| 상시 B (Air) | 8096            | 8098                | 설계심 상시 슬롯 B (blue/green 대기) · Air 한정 |

> Air 에서는 상시 설계심이 8094/8095·8096/8098 을 점유한다. Kyu 의 수동 `sim-try.sh`(8094/8095)는 MBP 에서 돌린다.
> Air 에서 수동으로 띄워야 하면 `--sp-port 8097 --sim-port 8099` 처럼 비어 있는 포트를 지정한다.

> iMac 에서 도는 R0(M2-1212-I)은 8089 · 8193 에 더해 8180~8188 만 쓴다. CI 와 겹치는 포트·DB 는 [`imac-hub.md`](imac-hub.md) 참고.

## 주입 방법

러너(`scripts/hub-runner.mjs`)가 허브 claude 세션을 띄울 때 `SIM_SP_PORT` / `SIM_PORT` 환경변수를
자동 주입한다. 허브 세션 안에서 `sim-try.sh` 를 호출하거나 storeport 를 직접 기동할 때 이 값이 쓰인다.

`sim-try.sh` 는 `--sp-port` / `--sim-port` 인자가 없으면 이 환경변수를 기본값으로 읽는다.
Kyu 가 직접 `sim-try.sh` 를 실행할 때는 환경변수가 없으므로 Kyu 슬롯(8094/8095) 로 fallback 된다.

## 기존 port-map.txt 와의 관계

`scripts/port-map.txt` 는 M0 단독 슬롯(8093/8095)만 기록된 구버전 문서다.
허브 간 포트 배정이 필요해지면서 이 파일이 단일 출처가 되었다.
port-map.txt 는 하위 호환용으로 유지하되, 신규 참조는 이 파일을 써라.

## --fork-ref / --storeport-ref 사용법

PR 브랜치를 설계심에 띄울 때 `--fork-ref` / `--storeport-ref` 를 지정한다.
예: `bash scripts/sim-try.sh main --fork-ref fix/my-pr-branch --sp-port 8090 --sim-port 8194`
없으면 기존처럼 fork `origin/master`, storeport `origin/main` 으로 기동한다.
