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

base="${VERCEL_GIT_PREVIOUS_SHA:-}"
[ -n "$base" ] || build "the first deployment of this branch"
# Vercel clones only the last commits, so the last deployed one may be missing.
git cat-file -e "$base^{commit}" 2>/dev/null ||
  git fetch --quiet --depth=1 "https://github.com/${VERCEL_GIT_REPO_OWNER:-}/${VERCEL_GIT_REPO_SLUG:-}.git" "$base" 2>/dev/null ||
  build "the last deployed commit cannot be read"

changed="$(git diff --name-only --no-renames "$base" HEAD)" || build "the changes cannot be read"
[ -n "$changed" ] || build "a redeploy of the same files asks for a new build"

while IFS= read -r file; do
  case "$file" in
    docs/* | specs/* | e2e/* | stories/* | .storybook/* | .github/* | .autopilot/* | .impeccable/*) ;;
    src/pages/*) build "$file changed" ;; # every file there is a page
    src/*/__tests__/*) ;;
    */*) build "$file changed" ;;
    *.md) ;; # in the root folder only: content/ and src/ are pages
    *) build "$file changed" ;;
  esac
done <<<"$changed"

echo "Skip: only files the site does not use changed:"
echo "$changed"
exit 0
