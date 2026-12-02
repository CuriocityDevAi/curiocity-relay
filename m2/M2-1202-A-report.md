# M2-1202-A 잔여 정리 리포트

잔여 정리: DB 0개 삭제/0개 보존 · 워크트리 0/0 · lock 0 · 사용 중 건너뜀 0 · 디스크 회수 약 0GB

---

## 조사 일시

2026-12-02 (오늘) — 실측 명령 출력 아래에 첨부

---

## [전] 목록

### 1. Postgres DB `storeport_sim_*`

```
$ psql -d postgres -c "SELECT datname, pg_database_size(datname) as size_bytes FROM pg_database WHERE datname LIKE 'storeport_sim_%' ORDER BY datname;"
 datname | size_bytes 
---------+------------
(0 rows)
```

**결과**: 대상 DB 없음 (0개)

### 2. `~/projects/storeport-sim-wts/*` 워크트리

```
$ ls -la ~/projects/storeport-sim-wts/
total 0
drwxr-xr-x@  2 kyu.lee  staff    64 Dec  2 05:50 .
drwxr-xr-x@ 78 kyu.lee  staff  2496 Dec  2 14:02 ..
```

**결과**: 디렉토리 존재하나 내용 없음 (0개)

git worktree list에서 "sim" 포함 항목 (참고 — `storeport_sim_wts/` 경로 아님):
```
/Users/kyu.lee/curiocity-live/storeport-wts/M0-1105-BL-wt   fd017bbc [feat/m0-1105-bk-qris-simulate]
/Users/kyu.lee/curiocity-live/storeport-wts/M0-1105-BM-wt   af2095b7 [test/m0-1105-bm-qris-simulate-integration]
/Users/kyu.lee/curiocity-live/storeport-wts/M0-1117-G-wt    0cf86bd3 [fix/m0-1117-g-xendit-simulate-refund]
/Users/kyu.lee/curiocity-live/storeport-wts/M2-1201-B-sim-clock  d5eb2f0b [feat/sim-clock]
/Users/kyu.lee/curiocity-live/storeport-wts/M2-1201-I       f66a5ce3 [test/pos-cd-sync-from-sim]
/Users/kyu.lee/projects/storeport-wts/M1-1201-I             9da7e3ae [fix/sim-clock-route]
```
→ 이들은 `~/projects/storeport-sim-wts/` 경로가 아니라 일반 storeport-wts 경로. 삭제 대상 아님.

### 3. 포트 8093 · 8095 LISTEN

```
$ lsof -i :8093 -i :8095 | grep LISTEN
No processes listening on 8093 or 8095
```

**결과**: 리스닝 프로세스 없음

### 4. Lock 파일 `${TMPDIR}/sim-boot-storeport.locks/*`

```
$ ls -la /var/folders/02/psgqn2ns1_x5tf9pqbdqnx240000gp/T//sim-boot-storeport.locks
total 0
drwxr-xr-x@    2 kyu.lee  staff      64 Dec  2 05:50 .
drwx------@ 4377 kyu.lee  staff  140064 Dec  2 14:02 ..
```

**결과**: 디렉토리 존재하나 lock 파일 없음 (0개)

---

## 정리 작업

삭제 대상 없음 — 모든 카테고리에서 잔여물 없음.

어젯밤 timeout된 2개 허브가 종료 시 DB/워크트리/lock을 정상 정리했거나, 생성 전에 timeout된 것으로 판단.

---

## [후] 목록

동일 — 전/후 변화 없음 (삭제 대상 0개였으므로).

| 항목 | 전 | 후 | 조치 |
|------|----|----|------|
| DB `storeport_sim_*` | 0개 | 0개 | 없음 |
| `storeport-sim-wts/` 워크트리 | 0개 | 0개 | 없음 |
| 포트 8093/8095 LISTEN | 0개 | 0개 | 없음 |
| Lock 파일 | 0개 | 0개 | 없음 |
| 사용 중 건너뜀 | 0개 | — | — |
| 디스크 회수 | — | — | ~0GB |

---

## 결론

시스템 이미 깨끗함. 별도 정리 조치 불필요.
