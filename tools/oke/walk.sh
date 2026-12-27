cd /home/claude/wtA; chown -R tester .
runuser -u tester -- env HOME=/home/tester PATH="$PATH" CHAT_SPEC="$1" NEXT_FONT_GOOGLE_MOCKED_RESPONSES=/home/claude/oke/fontmock.js PLAYWRIGHT_BROWSERS_PATH=/home/tester/pw timeout ${2:-575} bash apps/wing/e2e/chat-to-order.sh > /tmp/walk-$1.log 2>&1; echo "exit $?"
grep -aE "passed|failed|✘|^  [0-9]+\) |Error:" /tmp/walk-$1.log | head -20
