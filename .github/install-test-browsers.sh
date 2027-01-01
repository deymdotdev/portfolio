#!/usr/bin/env bash
# Installs the browsers for the tests, as "npx playwright install --with-deps" does,
# but in two parts that each stop after 3 minutes and try again, 3 times at most.
# GitHub's own Ubuntu package server sometimes sends the files so slowly that the
# install takes 10 to 30 minutes. It normally takes about 35 seconds.
set -uo pipefail

browsers=(chromium webkit)

retry() {
  local attempts=3 attempt code
  for ((attempt = 1; attempt <= attempts; attempt++)); do
    "$@" "$attempt" && return
    code=$?
    # timeout ends with 124, or 137 if it had to force the stop.
    local reason="failed with exit code $code"
    ((code == 124 || code == 137)) && reason="was stopped because it took too long"
    echo "::warning::$1: attempt $attempt of $attempts $reason."
  done
  echo "::error::$1 kept failing, so the tests can't run. See the attempts above. Usually a download server is slow or down: run the failed jobs again later."
  exit 1
}

# The system packages the browsers need.
install_packages() {
  if (($1 > 1)); then
    # Leave out the slow server, so that apt uses the next one on GitHub's list.
    sudo sed -i '/azure\.archive\.ubuntu\.com/d' /etc/apt/apt-mirrors.txt
    # A stop in the middle of an install can leave a program that is still ending, and
    # packages that must be finished first.
    sudo timeout --kill-after=10 60 sh -c \
      'while pgrep -x "apt-get|dpkg" > /dev/null; do sleep 1; done; dpkg --configure -a'
  fi
  # timeout runs as root, because it can't stop apt, which runs as root, otherwise.
  sudo env "PATH=$PATH" timeout --kill-after=10 180 npx playwright install-deps "${browsers[@]}"
}

install_browsers() {
  timeout --kill-after=10 180 npx playwright install "${browsers[@]}"
}

retry install_packages
retry install_browsers
