#!/bin/zsh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDKMAN_JDK21="$HOME/.sdkman/candidates/java/21.0.13.1+2-tem"

if [[ -x "$SDKMAN_JDK21/bin/java" ]]; then
  export JAVA_HOME="$SDKMAN_JDK21"
elif [[ -n "${JAVA_HOME:-}" ]]; then
  :
else
  echo "JDK 21 is required to build the Android app."
  exit 1
fi

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

cd "$ROOT/android"
./gradlew "$@"
