#!/usr/bin/env bash
# Vercel's Ignored Build Step (vercel.json "ignoreCommand"): exit 0 skips the build, exit 1 builds.
# Skips only when every file changed since the branch's last good deployment is one the site never
# uses: docs, specs, tests, stories, CI and agent files. Any doubt means build.
# FORCE_BUILD=1 in the project's environment variables turns the skipping off.
set -u
export GIT_TERMINAL_PROMPT=0

build() { echo "Build: $1"; exit 1; }

[ "${FORCE_BUILD:-}" = "1" ] && build "FORCE_BUILD is set"
git diff --quiet HEAD^ HEAD 2>/dev/null && build "an empty commit asks for a new build"

remote="https://github.com/${VERCEL_GIT_REPO_OWNER:-}/${VERCEL_GIT_REPO_SLUG:-}.git"
base="${VERCEL_GIT_PREVIOUS_SHA:-}"
if [ -n "$base" ]; then
  # Vercel clones only the last commits, so the last deployed one may be missing.
  git cat-file -e "$base^{commit}" 2>/dev/null ||
    git fetch --quiet --depth=1 "$remote" "$base" 2>/dev/null ||
    build "the last deployed commit cannot be read"
else
  # First deployment of a branch: compare with what main holds now.
  [ "${VERCEL_GIT_COMMIT_REF:-main}" = "main" ] && build "no earlier deployment to compare with"
  git fetch --quiet --depth=1 "$remote" main 2>/dev/null || build "main cannot be read"
  base=FETCH_HEAD
fi

changed="$(git diff --name-only --no-renames "$base" HEAD)" || build "the changes cannot be read"
[ -n "$changed" ] || build "a redeploy of the same files asks for a new build"

while IFS= read -r file; do
  case "$file" in
    docs/* | specs/* | e2e/* | stories/* | .storybook/* | .github/* | .autopilot/* | .impeccable/*) ;;
    src/*/__tests__/*) ;;
    */*) build "$file changed" ;;
    *.md) ;; # in the root folder only: content/ and src/ are pages
    *) build "$file changed" ;;
  esac
done <<<"$changed"

echo "Skip: only files the site does not use changed:"
echo "$changed"
exit 0
