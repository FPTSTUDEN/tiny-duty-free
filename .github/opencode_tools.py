#!/usr/bin/env python3
"""Facts about opencode runs and CI results, worked out without the model.

The agent can't be trusted to diagnose itself (it skipped the clock check and the gaps list in every run, and ticked
items its tests didn't prove), so each check is a command that reads logs, git and the session export, and posts
what it found as a PR comment. The agent's next run gets those comments in its prompt.

Commands (run from the repository root; used by .github/workflows/opencode.yml and deploy-pages.yml):
  summary       after an opencode run: time, context size, reads, test runs, ticks flipped; updates one PR comment
  verify-tests  after an opencode run: runs the browser tests the commit added or changed with and without its source
                changes; a test that passes without them proves nothing. `--plan` only says whether there are any
  ci-failure    after the PR's CI job: which step failed, with test names and error excerpts; updates one PR comment
  agent-check   for the agent, before it replies: minutes used, stray files, ticks flipped, tests changed so far

Environment: GH_TOKEN, REPO, NUMBER, RUN_URL, RUN_ID; DRY_RUN=1 prints comments instead of posting them.
verify-tests also reads BASE (the PR head before the run), HEAD_SHA (after it) and PW_CMD (the Playwright command).
"""
import collections
import json
import os
import re
import shlex
import subprocess
import sys
import tempfile
import time

MARK_SUMMARY = '<!-- opencode-run-summary -->'
MARK_TESTS = '<!-- opencode-test-check -->'
MARK_CI = '<!-- ci-failure -->'

# Compaction starts at input limit minus the reserve (opencode.json: input 150000, reserve 20000).
COMPACT_AT = int(os.environ.get('COMPACT_AT') or 130_000)
BIG_FILE_BYTES = 12_000


def run(cmd, **kw):
    try:
        return subprocess.run(cmd, text=True, capture_output=True, **kw)
    except OSError as error:  # the program isn't installed
        return subprocess.CompletedProcess(cmd, 127, '', str(error))


def out(cmd):
    r = run(cmd)
    return r.stdout if r.returncode == 0 else ''


def warn(message):
    print(f'::warning::{message}')


def fence(text):
    return '~~~~text\n' + text.replace('~~~~', '~ ~ ~ ~').rstrip('\n') + '\n~~~~'


def env_file(name):
    path = os.environ.get(name, '')
    try:
        with open(path, encoding='utf-8', errors='replace') as f:
            return re.sub(r'\x1b\[[0-9;]*m', '', f.read())
    except OSError:
        return ''


def post(marker, body, create=True):
    """Create or update the one comment that carries `marker`, so the PR doesn't collect a comment per run."""
    body = f'{marker}\n{body.strip()}\n'
    if os.environ.get('DRY_RUN'):
        print(body)
        return
    repo, number = os.environ.get('REPO'), os.environ.get('NUMBER')
    if not repo or not number:
        print(body)
        return
    ids = run(['gh', 'api', f'repos/{repo}/issues/{number}/comments', '--paginate', '--jq',
               f'.[] | select(.body | contains("{marker}")) | .id']).stdout.split()
    path = os.path.join(os.environ.get('RUNNER_TEMP', tempfile.gettempdir()), 'opencode-comment.md')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(body)
    if ids:
        r = run(['gh', 'api', '-X', 'PATCH', f'repos/{repo}/issues/comments/{ids[-1]}', '-F', f'body=@{path}', '--silent'])
    elif create:
        r = run(['gh', 'api', f'repos/{repo}/issues/{number}/comments', '-F', f'body=@{path}', '--silent'])
    else:
        return
    if r.returncode:
        warn('Could not post the comment: ' + r.stderr.strip()[:300])


# ---------------------------------------------------------------- git helpers

def test_title(line):
    m = re.match(r"\s*test(?:\.\w+)?\(\s*(['\"`])(.+?)\1\s*,", line)
    return m.group(2) if m else None


def test_ranges(text):
    """[(title, first line, last line)] of the top-level test(...) blocks in a spec file (1-based, inclusive)."""
    ranges, current = [], None
    for number, line in enumerate(text.splitlines(), 1):
        title = test_title(line) if line.startswith('test') else None
        if title:
            current = [title, number, number]
            ranges.append(current)
        elif current and line.startswith('})'):
            current[2] = number
            current = None
        elif current:
            current[2] = number
    return ranges


def tests_touched(diff, text):
    """Titles of the tests in `text` (a spec file) that `diff` (git diff -U0 of that file) adds or changes, and whether
    it also changed code outside any test (shared helpers, imports, constants), which could affect every test."""
    ranges = test_ranges(text)
    titles, outside = [], False
    for line in diff.splitlines():
        m = re.match(r'^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@', line)
        if not m:
            continue
        start, count = int(m.group(1)), int(m.group(2) if m.group(2) is not None else 1)
        first, last = (start, start + count - 1) if count else (start, start + 1)  # a pure deletion: the lines around it
        hit = False
        for title, a, b in ranges:
            if a <= last and first <= b:
                hit = True
                if title not in titles:
                    titles.append(title)
        if not hit:
            outside = True
    return titles, outside


def ticks_from_diff(diff):
    """Plan items a diff of TODO*.md newly ticks [x]: [(title, previous mark)]."""
    old, new = {}, {}
    for line in diff.splitlines():
        m = re.match(r'^([+-])- \[(.)\] \*\*(.+?)\*\*', line)
        if m:
            (old if m.group(1) == '-' else new)[m.group(3)] = m.group(2)
    return [(title, old.get(title, ' ')) for title, mark in new.items() if mark == 'x' and old.get(title) != 'x']


def stray_files(names):
    return [n for n in names if n in ('package-lock.json', 'yarn.lock') or n.startswith(('test-results/', 'playwright-report/'))]


def minutes_used():
    started = os.environ.get('OPENCODE_RUN_STARTED')
    return (time.time() - int(started)) / 60 if started and started.isdigit() else None


# ---------------------------------------------------------------- summary

def load_session():
    """The latest opencode session as (full export, sanitized export text), or (None, reason)."""
    if os.environ.get('EXPORT_JSON'):  # a saved export, for trying the analysis without the CLI
        with open(os.environ['EXPORT_JSON'], encoding='utf-8') as f:
            return json.load(f), 'saved export'
    r = run(['opencode', 'session', 'list', '--format', 'json', '-n', '1'])
    sid = None
    try:
        sid = json.loads(r.stdout)[0]['id']
    except Exception:
        m = re.search(r'ses_[A-Za-z0-9]+', r.stdout + r.stderr)
        sid = m.group(0) if m else None
    if not sid:
        return None, 'no session found (' + (r.stderr.strip()[:120] or 'empty list') + ')'
    full = run(['opencode', 'export', sid])
    try:
        data = json.loads(full.stdout)
    except Exception:
        return None, 'export was not JSON: ' + (full.stderr.strip()[:120] or full.stdout[:120])
    target = os.environ.get('EXPORT_FILE')
    if target:
        clean = run(['opencode', 'export', sid, '--sanitize'])
        with open(target, 'w', encoding='utf-8') as f:
            f.write(clean.stdout)
    return data, sid


def analyse(data):
    facts = collections.defaultdict(int)
    facts.update(peak=0, last=0, whole=[], tools=collections.Counter(), final='', first=None, finish=None)
    for message in data.get('messages', []):
        info, parts = message.get('info') or {}, message.get('parts') or []
        if info.get('role') == 'assistant':
            facts['steps'] += 1
            tokens = info.get('tokens') or {}
            cache = tokens.get('cache') or {}
            context = (tokens.get('input') or 0) + (cache.get('read') or 0) + (cache.get('write') or 0)
            if context:
                facts['peak'] = max(facts['peak'], context)
                facts['last'] = context
            if info.get('summary'):
                facts['compactions'] += 1
            stamp = info.get('time') or {}
            facts['first'] = min(filter(None, [facts['first'], stamp.get('created')]), default=None)
            facts['finish'] = max(filter(None, [facts['finish'], stamp.get('completed')]), default=None)
            text = ''.join(p.get('text', '') for p in parts if p.get('type') == 'text')
            if text.strip():
                facts['final'] = text
        for part in parts:
            if part.get('type') != 'tool':
                continue
            name = part.get('tool') or '?'
            facts['tools'][name] += 1
            state = part.get('state') or {}
            args = state.get('input') or {}
            if name == 'read' and 'limit' not in args and 'offset' not in args:
                facts['whole'].append(args.get('filePath', '?'))
            if name in ('bash', 'shell'):
                command = args.get('command', '')
                if 'OPENCODE_RUN_STARTED' in command or 'date +%s' in command:
                    facts['clock'] += 1
                if re.search(r'playwright\s+test', command):
                    facts['browser_runs'] += 1
    return facts


def repo_path(path):
    root = os.getcwd() + os.sep
    return path[len(root):] if path.startswith(root) else path


def file_kb(path):
    try:
        return os.path.getsize(path) // 1024
    except OSError:
        return None


def summary():
    base = os.environ.get('PR_HEAD_BEFORE', '')
    run_url = os.environ.get('RUN_URL', '')
    minutes = minutes_used()
    rows, needs = [], []
    if minutes is not None:
        rows.append(('Time', f'{minutes:.0f} min (the job stops the agent at 20)'))
    data, session = load_session()
    if data is None:
        rows.append(('Session export', f'not available: {session}'))
    else:
        f = analyse(data)
        calls = sum(f['tools'].values())
        rows.append(('Model steps / tool calls', f"{f['steps']} / {calls}"))
        peak = f['peak']
        rows.append(('Context', f"peak {peak:,} tokens, last {f['last']:,}; compaction starts at {COMPACT_AT:,}; compactions: {f['compactions']}"))
        if peak >= 0.8 * COMPACT_AT and not f['compactions']:
            needs.append(f'Context reached {peak * 100 // COMPACT_AT}% of the compaction threshold without compacting.')
        whole = collections.Counter(repo_path(p) for p in f['whole'])
        big = [(p, file_kb(p)) for p in whole if (file_kb(p) or 0) * 1024 >= BIG_FILE_BYTES]
        rows.append(('Files read whole', f'{sum(whole.values())}' + (': ' + ', '.join(f'{p} ({kb} KB)' for p, kb in big) if big else '')))
        if big:
            needs.append('Read large files whole instead of with offset/limit.')
        rows.append(('Browser test runs', str(f['browser_runs'])))
        rows.append(('Clock checked', 'yes' if f['clock'] else 'no'))
        has_gaps = bool(re.search(r'not done\s*/\s*not checked', f['final'], re.I))
        rows.append(('Reply ends with "Not done / not checked"', 'yes' if has_gaps else 'no'))
        if not has_gaps:
            needs.append('The reply has no "Not done / not checked" list.')
        tools = ', '.join(f'{n} {c}' for n, c in f['tools'].most_common(6))
        rows.append(('Tools', tools))
    if base and out(['git', 'cat-file', '-t', base]).strip() != 'commit':
        run(['git', 'fetch', '--no-tags', '--quiet', 'origin', base])
    if base and out(['git', 'cat-file', '-t', base]).strip() == 'commit':
        commits = out(['git', 'log', '--oneline', f'{base}..HEAD']).strip().splitlines()
        rows.append(('Commits', ('<br>'.join(f'`{c[:7]}` {c[8:90]}' for c in commits)) if commits else 'none'))
        names = out(['git', 'diff', '--name-only', '--diff-filter=d', base, 'HEAD']).split('\n')
        stray = stray_files([n for n in names if n])
        if stray:
            needs.append('Commits still contain files that should not be committed: ' + ', '.join(stray[:5]))
        ticks = ticks_from_diff(out(['git', 'diff', '-U0', base, 'HEAD', '--', 'TODO*.md']))
        if ticks:
            rows.append(('Ticked `[x]`', ', '.join(f'{t.rstrip(".")} (was `[{m}]`)' for t, m in ticks)))
            needs.append('Items ticked `[x]` by the agent: not confirmed until the PR checks pass and the "Test check" comment is clean.')
    else:
        rows.append(('Commits', 'unknown (no PR head recorded before the run)'))
    lines = [f'### Run summary ([run {os.environ.get("RUN_ID", "")}]({run_url}), agent step: {os.environ.get("OUTCOME", "?")})', '',
             '| | |', '|---|---|'] + [f'| {k} | {v} |' for k, v in rows]
    if needs:
        lines += ['', '**Needs a look**'] + [f'- {n}' for n in needs]
    post(MARK_SUMMARY, '\n'.join(lines))


# ---------------------------------------------------------------- verify-tests

def js_escape(text):
    return re.sub(r'[.*+?^${}()|\[\]\\]', lambda m: '\\' + m.group(0), text)


def playwright(titles, label):
    """Run the named browser tests. Returns {title: True/False}; titles that didn't run are missing."""
    result_file = os.path.join(tempfile.gettempdir(), f'pw-{label}.json')
    cmd = shlex.split(os.environ.get('PW_CMD', 'pnpm exec playwright test')) + [
        '-g', '|'.join(js_escape(t) for t in titles), '--workers=2', '--reporter=json']
    env = dict(os.environ, PLAYWRIGHT_JSON_OUTPUT_NAME=result_file)
    try:
        r = subprocess.run(cmd, text=True, capture_output=True, env=env, timeout=900)
    except subprocess.TimeoutExpired:
        warn(f'Playwright timed out ({label})')
        return {}
    try:
        with open(result_file, encoding='utf-8') as f:
            report = json.load(f)
    except Exception:
        print(r.stdout[-1500:], r.stderr[-1500:])
        return {}
    outcome = {}

    def walk(suite):
        for spec in suite.get('specs', []):
            outcome[spec.get('title')] = bool(spec.get('ok'))
        for child in suite.get('suites', []):
            walk(child)
    for suite in report.get('suites', []):
        walk(suite)
    return outcome


def spec_tests(base, head):
    """Tests added or changed between two commits (head=None: the working tree) across TEST_GLOB files."""
    glob = os.environ.get('TEST_GLOB', 'tests/*.spec.mjs')
    source_dir = os.environ.get('SOURCE_DIR', 'src')
    titles, outside = [], False
    for path in out(['git', 'diff', '--name-only', '--diff-filter=d', base] + ([head] if head else []) + ['--', glob]).split():
        diff = out(['git', 'diff', '-U0', base] + ([head] if head else []) + ['--', path])
        if head:
            text = out(['git', 'show', f'{head}:{path}'])
        else:
            with open(path, encoding='utf-8') as f:
                text = f.read()
        found, other = tests_touched(diff, text)
        titles += [t for t in found if t not in titles]
        outside = outside or other
    return titles, outside


def plan_verify():
    base, head = os.environ.get('BASE', ''), os.environ.get('HEAD_SHA') or 'HEAD'
    if not base:
        return None
    titles, helper = spec_tests(base, head)
    source_dir = os.environ.get('SOURCE_DIR', 'src')
    names = [n for n in out(['git', 'diff', '--name-only', base, head]).split('\n') if n]
    source = [n for n in names if n.startswith(source_dir + '/')]
    return titles, helper, source


def verify_tests():
    plan = plan_verify()
    proceed = bool(plan and plan[0] and plan[2])
    if '--plan' in sys.argv:
        line = f'proceed={"true" if proceed else "false"}'
        print(line)
        if os.environ.get('GITHUB_OUTPUT'):
            with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
                f.write(line + '\n')
        return
    if not proceed:
        print('No changed browser tests with source changes to check.')
        return
    if os.environ.get('CI') != 'true' and os.environ.get('ALLOW_REVERT') != '1':
        sys.exit('verify-tests rewrites the working tree; run it in CI, or set ALLOW_REVERT=1 in a throwaway checkout.')
    titles, helper, source = plan
    base = os.environ['BASE']
    with_change = playwright(titles, 'with')
    passing = [t for t in titles if with_change.get(t)]
    without = {}
    if passing:
        for path in source:
            if run(['git', 'cat-file', '-e', f'{base}:{path}']).returncode == 0:
                run(['git', 'checkout', base, '--', path])
            elif os.path.exists(path):
                os.remove(path)
        without = playwright(passing, 'without')
    rows, bad = [], []
    source_dir = os.environ.get('SOURCE_DIR', 'src')
    for title in titles:
        a, b = with_change.get(title), without.get(title)
        first = 'not run' if a is None else ('pass' if a else '**fails**')
        if a is None:
            second = '-'
        elif not a:
            second = '-'
        elif b is None:
            second = 'not run'
        elif b:
            second = "**passes** (it can't fail without the change, so it doesn't prove it)"
            bad.append(title)
        else:
            second = 'fails (as it should)'
        rows.append(f'| {title.replace("|", "/")} | {first} | {second} |')
    lines = [f'### Test check ([run {os.environ.get("RUN_ID", "")}]({os.environ.get("RUN_URL", "")}))', '',
             f'Ran the {len(titles)} browser test(s) this run added or changed, with and without its changes to {len(source)} file(s) under `{source_dir}`.', '',
             '| test | with the change | without it |', '|---|---|---|'] + rows
    if bad:
        lines += ['', f'{len(bad)} test(s) pass without the change. Make them check the new behaviour (something that is wrong or missing without it), then re-run.']
    elif all(with_change.get(t) for t in titles):
        lines += ['', 'Each test fails without the change.']
    if helper:
        lines += ['', 'The spec file changed outside any test too (a shared helper, an import or a constant); tests that use it weren\'t singled out.']
    post(MARK_TESTS, '\n'.join(lines))


# ---------------------------------------------------------------- ci-failure

def first_lines(text, count):
    return '\n'.join([l for l in text.splitlines() if l.strip()][:count])


def playwright_failures(text):
    summary_line = ', '.join(f'{n} {w}' for n, w in re.findall(r'^\s+(\d+) (failed|flaky|passed|skipped)', text, re.M))
    blocks = list(re.finditer(r'^\s+\d+\) \[[\w-]+\] › (.+?)\s*$', text, re.M))
    lines = [f'**Browser tests:** {summary_line or "failed"}']
    seen = {}
    shown_blocks = []
    for i, m in enumerate(blocks):
        if m.group(1) in seen:
            seen[m.group(1)] += 1
        else:
            seen[m.group(1)] = 1
            shown_blocks.append((i, m))
    for i, m in shown_blocks[:6]:
        end = blocks[i + 1].start() if i + 1 < len(blocks) else len(text)
        body = text[m.end():end].splitlines()
        shown, culprit = [], None
        for l in body:
            if re.match(r'\s+(Call log:|Error Context:|attachment)', l):
                break
            if l.strip() and len(shown) < 8:
                shown.append(l.rstrip()[:160])
        for l in body:
            if re.match(r'^\s*>\s*\d+\s*\|', l):
                culprit = l.rstrip()[:160]
                break
        times = f' (failed {seen[m.group(1)]} times)' if seen[m.group(1)] > 1 else ''
        lines.append(f'\n- `{m.group(1)}`{times}\n' + fence('\n'.join(shown + ([culprit] if culprit else ''))))
    if len(shown_blocks) > 6:
        lines.append(f'\n… and {len(shown_blocks) - 6} more failing tests.')
    return '\n'.join(lines)


def unit_failures(text):
    lines = text.splitlines()
    shown = []
    for i, l in enumerate(lines):
        if re.match(r'^\s*not ok \d+ - ', l) and len(shown) < 5:
            block = [l.strip()]
            for nxt in lines[i + 1:i + 14]:
                if re.match(r'^\s*(ok|not ok) \d+ - |^# Subtest', nxt):
                    break
                if re.search(r'error:|expected:|actual:|message:|\+ |\- ', nxt) or nxt.strip().startswith(('Error', 'AssertionError')):
                    block.append(nxt.rstrip()[:160])
            shown.append('\n'.join(block))
    return '**Unit tests** failed:\n' + fence('\n\n'.join(shown) if shown else first_lines(text, 15))


def ci_failure():
    sha = os.environ.get('SHA', '')[:7]
    url = os.environ.get('RUN_URL', '')
    steps = [('Type check', 'TSC'), ('Unit tests', 'UNIT'), ('Browser tests', 'E2E')]
    failed = [(n, k) for n, k in steps if os.environ.get(f'{k}_OUTCOME') == 'failure']
    if not failed:
        post(MARK_CI, f'### CI passing on `{sha}` ([run]({url}))', create=False)
        return
    parts = [f'### CI failed on `{sha}` ([run]({url}))']
    for name, key in failed:
        text = env_file(f'{key}_LOG')
        if key == 'E2E':
            parts.append(playwright_failures(text))
        elif key == 'UNIT':
            parts.append(unit_failures(text))
        else:
            parts.append(f'**{name}** failed:\n' + fence(first_lines(text, 15)))
    body = '\n\n'.join(parts)
    post(MARK_CI, body[:3800])


# ---------------------------------------------------------------- agent-check

def agent_check():
    minutes = minutes_used()
    print('Minutes used:', f'{minutes:.0f} of 20 (stop changing code at 12)' if minutes is not None else 'unknown (OPENCODE_RUN_STARTED not set)')
    status = [l[3:] for l in out(['git', 'status', '--porcelain']).splitlines()]
    stray = stray_files(status)
    print('Files that must not be committed:', ', '.join(stray) if stray else 'none')
    ticks = ticks_from_diff(out(['git', 'diff', '-U0', 'HEAD', '--', 'TODO*.md']))
    print('Ticked [x] in your changes:', ', '.join(f'{t.rstrip(".")} (was [{m}])' for t, m in ticks) if ticks else 'none')
    if ticks:
        print('  -> Only keep [x] if a browser test you ran in this job passes and would fail without the feature; otherwise [~].')
    titles, helper = spec_tests('HEAD', None)
    print('Browser tests you added or changed:', '; '.join(titles) if titles else 'none')
    if titles:
        print('  -> For each: has it been run, and would it fail without your change?')
    print('Now end your reply with "Not done / not checked" and list what these lines show is still open.')


COMMANDS = {'summary': summary, 'verify-tests': verify_tests, 'ci-failure': ci_failure, 'agent-check': agent_check}

if __name__ == '__main__':
    command = COMMANDS.get(sys.argv[1] if len(sys.argv) > 1 else '')
    if not command:
        sys.exit(__doc__)
    try:
        command()
    except SystemExit:
        raise
    except Exception as error:  # a diagnostic must never fail the run it reports on
        warn(f'{sys.argv[1]} failed: {error!r}')
