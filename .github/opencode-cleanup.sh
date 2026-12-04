#!/usr/bin/env bash
# Runs after a successful opencode step. The agent's commit is made and pushed by the opencode action, so a rule like
# "don't commit lock files or test-results" can only be enforced here: take those files out of the branch with a
# follow-up commit and say so on the PR. Run by .github/workflows/opencode.yml.
# Inputs (env): GH_TOKEN (also used to push), REPO, NUMBER, DEFAULT_BRANCH, STRAY_FILES (JSON array of paths).
set -uo pipefail

branch=$(git branch --show-current)
if [ -z "$branch" ] || [ "$branch" = "${DEFAULT_BRANCH:-main}" ]; then
  echo "On '${branch:-a detached HEAD}': nothing to clean."
  exit 0
fi

# Stray file patterns: from the STRAY_FILES env var, else pnpm/Playwright defaults.
if [ -n "${STRAY_FILES:-}" ]; then
  mapfile -d '' bad < <(printf '%s' "$STRAY_FILES" | python3 -c 'import json,sys; print("\0".join(json.load(sys.stdin)), end="")')
else
  mapfile -d '' bad < <(git ls-files -z -- package-lock.json yarn.lock test-results playwright-report)
fi
if [ "${#bad[@]}" -eq 0 ]; then
  echo "No files to remove."
  exit 0
fi

list=$(printf '%s\n' "${bad[@]}")
count=${#bad[@]}
note="$RUNNER_TEMP/opencode-cleanup.md"
# The opencode action puts its own credential header on git while it runs and puts back whatever was there before,
# which can leave none. Give this push its own, the same way the action does (x-access-token with the job's token).
auth="AUTHORIZATION: basic $(printf 'x-access-token:%s' "${GH_TOKEN:-}" | base64 -w0)"
git rm -q --cached -- "${bad[@]}"
if git commit -q -m "Remove files that shouldn't be committed" -m "package-lock.json, yarn.lock, test-results/ and playwright-report/ came in with the opencode agent's changes (CI rules: .github/opencode-ci.md)." \
   && git -c "http.https://github.com/.extraheader=$auth" push -q origin "HEAD:$branch"; then
  result="Removed from \`$branch\` in a follow-up commit: the agent committed files this repo doesn't track."
else
  result="Couldn't push the clean-up (the branch may have moved). Remove these from \`$branch\` yourself with \`git rm --cached\`."
  echo "::warning title=opencode clean-up not pushed::$count file(s) that shouldn't be committed are still on $branch"
fi

{
  echo "<!-- opencode-cleanup -->"
  echo "### opencode clean-up"
  echo
  echo "$result"
  echo
  echo '~~~~text'
  printf '%s\n' "$list" | head -n 20 | sed 's/~~~~/~ ~ ~ ~/g'
  if [ "$count" -gt 20 ]; then echo "… and $((count - 20)) more"; fi
  echo '~~~~'
} > "$note"
if [ -n "${NUMBER:-}" ]; then
  gh api "repos/$REPO/issues/$NUMBER/comments" -F "body=@$note" --silent || echo "::warning::Couldn't comment on #$NUMBER"
else
  cat "$note"
fi
