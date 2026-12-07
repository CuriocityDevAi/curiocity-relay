# runner-selfupdate-blocked 2026-12-07T07-23-20-507Z

러너: v8.11.2
사유: preflight 실패 · stage=selftest:--selftest-stale-lock
원 target: hub-runner-v8.11.mjs
원 sha: 5be788054f783ea333d715b49d486cbdf67a1cf312043c20853c0d558a658209

## preflight 로그
```
node --check hub-runner-v8.11.mjs → status=0
selftest --selftest-stale-lock → status=1 
```
