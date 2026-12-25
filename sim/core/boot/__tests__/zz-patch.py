# 임시(R0-1219-FX) — CI 안에서만 ds.sh 에 기록을 심는다
p='scripts/ds.sh'; s=open(p).read()
a="""  [[ -n "$pid" ]] && ps -o command= -p "$pid" 2>/dev/null | grep -qE 'ds\\.sh|cmds\\.sh'
"""
assert a in s
s=s.replace(a,"""  local zz zc=0; zz=$(ps -o command= -p "$pid" 2>&1) || zc=$?
  [[ -n "$pid" ]] && ps -o command= -p "$pid" 2>/dev/null | grep -qE 'ds\\.sh|cmds\\.sh'; local zr="${PIPESTATUS[*]}"
  [[ "$zr" == "0 0" ]] || echo "$(date +%s%3N) 거짓 나=$$ hub=${HUB_RUNNER_HUB:-}${SIM_UP_HUB:-} 부른곳=${FUNCNAME[*]} pid=[$pid] ps=[$zz] $zc 종료들=$zr 자리=$(ls -la --time-style=+%s.%N "$1" 2>&1 | tr '\\n' ';') pid파일=[$(cat "$1/pid" 2>&1)]" >> /tmp/zz-wait.log
  [[ "$zr" == "0 0" ]]
""")
b="""  while ! mkdir "$d" 2>/dev/null; do"""
assert b in s
s=s.replace(b,"""  echo "$(date +%s%3N) 켜기 나=$$ $d hub=${HUB_RUNNER_HUB:-} 있나=$([[ -d "$d" ]] && ls "$d" | tr '\\n' ' ')" >> /tmp/zz-wait.log
"""+b)
c="""app_waiting "$d" || { rm -rf "$d"; continue; }"""
assert c in s
s=s.replace(c,"""app_waiting "$d" || { echo "$(date +%s%3N) 지움 나=$$ $d hub=${HUB_RUNNER_HUB:-}" >> /tmp/zz-wait.log; rm -rf "$d"; continue; }""")
open(p,'w').write(s)
s=open(p).read()
L='echo "$(date +%s%3N) {} 나=$$ hub=${{HUB_RUNNER_HUB:-}} $DS_DIR {}" >> /tmp/zz-wait.log'
def put(anchor, line, after=True):
    global s
    assert s.count(anchor)==1,(s.count(anchor),anchor); s=s.replace(anchor, anchor+line if after else line+anchor)
put('  chmod 700 "$d"; by_hub', '  '+L.format('자리만듦','$d')+'\n', after=False)
put('  touch "$d/async"', '  '+L.format('async','$d 안=$(ls $d 2>&1 | tr \'\\n\' \' \')')+'\n', after=False)
put('    code=$(cat "$d/code"); job_say', '    '+L.format('done답','$d code=$(cat $d/code) out=$(tr \'\\n\' \'/\' < $d/out) ls=$(ls -la --time-style=+%s.%N $d | tr \'\\n\' \';\')')+'\n', after=False)
put('  rm -rf "$d"   # 문자보다', '  '+L.format('자리비움','$d')+'\n', after=False)
put('  echo $? > "$d/code"; touch "$d/done"', '  zc=$?; '+L.format('코드적음','$d $zc')+'; (exit $zc)\n', after=False)
open(p,'w').write(s)
