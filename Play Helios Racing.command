#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
setopt PIPE_FAIL
umask 077
mkdir -p .apex || exit 1
print 'Starting Mumbai Street GP. Keep this window open while playing.'
HELIOS_SAFARI=1 node server.mjs 2>&1 | tee .apex/launch.log
result=$?
if (( result != 0 && result != 130 )); then
  print "Launch failed. Details saved in $PWD/.apex/launch.log"
  if [[ -t 0 ]]; then read -r '?Press Return to close.'; fi
fi
exit $result
