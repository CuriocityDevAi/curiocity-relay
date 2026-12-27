cd /home/claude/wtA/apps/careagent-brain
runuser -u tester -- env HOME=/home/tester PATH="$PATH" timeout ${2:-590} npx vitest run --testTimeout=60000 --shard=$1/3 2>&1 | grep -aE "^ FAIL|^ +×|^ +Tests |^(Assertion)?Error:" | cut -c1-250 | head -20
