import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'git',
  track: 'devops',
  order: 5,
  title: 'Version control with Git',
  why: 'Everything (code, infra, config) lives in Git.',
  level: 'Beginner',
  duration: '1–2 weeks',
  tldr:
    'Git records snapshots of your project as **commits**, each pointing to its parent, forming a history you can branch, merge and rewind. A **branch** is just a movable label on a commit, so branching is cheap. Teams collaborate through a shared remote (GitHub, GitLab, Bitbucket) using pull requests, reviews and protected branches. In DevOps, Git is also the source of truth for infrastructure and deployments: if it is not in Git, it does not exist.',
  analogy:
    'Git is a save-game system for your project. Each commit is a save point you can return to. Branches let you try a risky level without losing your main save, and merging brings the progress back. The remote is the cloud save your whole team shares.',
  topics: [
    {
      title: 'Git basics',
      subtopics: ['init, clone, add, commit', 'status, log, diff', '.gitignore', 'Remotes, push, pull, fetch'],
      blocks: [
        { type: 'p', text: 'Git keeps your files in three local places plus a remote. The **working directory** is the files you edit. The **staging area** (or index) is where you collect the exact changes for the next commit. The **local repository** (the hidden `.git` folder) stores every commit. The **remote** is a copy on a server that the team shares. Most Git confusion disappears once you know which of the four places a command touches.' },
        {
          type: 'iso',
          scene: {
            title: 'Where your changes live: the four areas',
            nodes: [
              { id: 'wd', kind: 'code', x: 0, y: 2, label: 'Working dir', sub: 'files you edit', desc: 'The normal files on disk. Git notices changes here but does not record them yet.' },
              { id: 'stage', kind: 'doc', x: 2.6, y: 2, label: 'Staging area', sub: 'next commit', color: 'yellow', desc: 'A draft of the next commit. `git add` copies chosen changes here, so one commit can contain just part of your edits.' },
              { id: 'local', kind: 'db', x: 5.2, y: 2, label: 'Local repo', sub: '.git/', color: 'purple', desc: 'The full history: every commit, branch and tag. Works offline.' },
              { id: 'remote', kind: 'cloud', x: 8, y: 2, label: 'Remote', sub: 'origin (GitHub)', color: 'blue', desc: 'The shared copy on a server. Named `origin` by default when you clone.' },
              { id: 'track', kind: 'doc', x: 5.6, y: 4.6, label: 'origin/main', sub: 'remote-tracking', color: 'teal', appear: 4, desc: 'Your local snapshot of where the remote’s branches were at the last fetch. Updated only by `fetch`/`pull`.' },
            ],
            edges: [{ from: 'wd', to: 'stage' }, { from: 'stage', to: 'local' }, { from: 'local', to: 'remote' }, { from: 'remote', to: 'track', dashed: true }],
            steps: [
              { title: 'Edit files', text: 'You change `app.py` and `README.md`. `git status` shows them as “modified, not staged”.', focus: ['wd'], badges: [{ node: 'wd', text: '2 modified', tone: 'warn' }] },
              { title: 'git add', text: '`git add app.py` stages just that file. The README change stays out of the next commit.', focus: ['wd', 'stage'], flows: [{ from: 'wd', to: 'stage', label: 'add app.py' }] },
              { title: 'git commit', text: '`git commit -m "fix: handle empty cart"` saves the staged snapshot as a new commit with an ID like `a1b2c3d`.', focus: ['stage', 'local'], flows: [{ from: 'stage', to: 'local', label: 'commit' }], badges: [{ node: 'local', text: 'a1b2c3d', tone: 'good' }] },
              { title: 'git push', text: '`git push origin my-branch` uploads your new commits to the remote so others can see them.', focus: ['local', 'remote'], flows: [{ from: 'local', to: 'remote', label: 'push', color: 'green' }] },
              { title: 'git fetch', text: 'Teammates pushed too. `git fetch` downloads their commits into `origin/main` **without** touching your files or branches.', focus: ['remote', 'track'], flows: [{ from: 'remote', to: 'track', label: 'fetch' }] },
              { title: 'git pull = fetch + merge', text: '`git pull` fetches and then merges (or rebases, with `--rebase`) `origin/main` into your current branch and working directory.', focus: ['track', 'local', 'wd'], flows: [{ from: 'track', to: 'local', label: 'merge' }, { from: 'local', to: 'wd', label: 'checkout' }] },
            ],
          },
        },
        { type: 'h', text: 'init, clone, add, commit' },
        { type: 'p', text: '`git init` turns a folder into a new repository. `git clone <url>` copies an existing repo, including its full history, and sets up the `origin` remote. `git add` stages changes; `git add -p` lets you pick individual hunks, which keeps commits focused. `git commit` records the staged snapshot with a message, author and timestamp.' },
        { type: 'code', lang: 'bash', title: 'first steps', code: `
git clone git@github.com:acme/shop.git && cd shop
git config --global user.name "Ana Dev"; git config --global user.email ana@acme.com

echo "print('hi')" > hello.py
git add hello.py            # stage one file  (git add -p = choose hunks interactively)
git commit -m "feat: add hello script"` },
        { type: 'h', text: 'status, log, diff' },
        { type: 'p', text: '`git status` answers “what state is everything in?”: current branch, staged, unstaged and untracked files. `git log` shows history; `--oneline --graph --all` draws branches. `git diff` shows unstaged changes, `git diff --staged` shows what will be committed, and `git diff main..feature` compares branches.' },
        { type: 'code', lang: 'bash', title: 'looking around', code: `
git status -sb                          # short status + branch info
git log --oneline --graph --all -15     # last 15 commits as a graph
git log -p -- src/payment.py            # every change to one file, with diffs
git diff                                # working dir vs staging
git diff --staged                       # staging vs last commit
git blame -L 40,60 src/payment.py       # who last changed lines 40-60, and in which commit` },
        { type: 'h', text: '.gitignore' },
        { type: 'p', text: 'A `.gitignore` file lists patterns Git should never track: build output, dependencies, logs, local editor files and, most importantly, **secrets**. It only affects untracked files; if something was already committed you must `git rm --cached` it (and rotate the secret, since it is still in history).' },
        { type: 'code', lang: 'text', title: '.gitignore', code: `
# dependencies and build output
node_modules/
dist/
__pycache__/
*.pyc
# environment and secrets
.env
*.pem
terraform.tfstate*
.terraform/
# OS / editor noise
.DS_Store
.idea/` },
        { type: 'h', text: 'Remotes, push, pull, fetch' },
        { type: 'p', text: 'A **remote** is a named URL of another copy of the repo; `origin` is the default. `git push` uploads your commits; it is rejected if the remote has commits you do not have (you must integrate them first). `git fetch` downloads others’ commits into remote-tracking branches like `origin/main`, safely, without changing your work. `git pull` is fetch + merge (or rebase). Many engineers prefer `fetch` then a deliberate `rebase`/`merge` so nothing surprising happens.' },
        { type: 'code', lang: 'bash', title: 'working with remotes', code: `
git remote -v                         # list remotes
git fetch origin                      # get new commits, touch nothing
git log --oneline main..origin/main   # what did teammates add?
git pull --rebase origin main         # replay my local commits on top of theirs
git push -u origin feature/cart       # push branch and remember the upstream` },
      ],
    },
    {
      title: 'Branching & merging',
      subtopics: ['Branches', 'Merge vs rebase', 'Conflict resolution', 'Cherry-pick', 'Stash', 'Reset vs revert'],
      blocks: [
        { type: 'h', text: 'Branches' },
        { type: 'p', text: 'Each commit stores a snapshot and a pointer to its **parent** commit, forming a chain. A **branch** is nothing more than a tiny file containing one commit ID: a sticky note saying “`main` is here”. When you commit, the current branch’s note moves forward. **HEAD** points to the branch you are on. Because a branch is just a pointer, creating one is instant and free, so use one for every piece of work.' },
        { type: 'code', lang: 'bash', title: 'branch commands', code: `
git switch -c feature/cart     # create and switch (older: git checkout -b)
git branch                     # list local branches, * marks current
git switch main                # go back
git branch -d feature/cart     # delete after it is merged
cat .git/refs/heads/main       # proof: a branch is just a commit ID in a file` },
        { type: 'h', text: 'Merge vs rebase' },
        { type: 'p', text: 'When `main` moved on while you worked on a branch, there are two ways to combine them. **Merge** creates a new **merge commit** with two parents, preserving the exact history of what happened (true, but can look messy). **Rebase** takes your branch’s commits and **replays** them on top of the latest `main`, creating new copies with new IDs, so history becomes one straight line (clean, but rewritten).' },
        {
          type: 'iso',
          scene: {
            title: 'Merge vs rebase, commit by commit',
            caption: 'Circles of history: main runs along the top, the feature branch underneath.',
            nodes: [
              { id: 'a', kind: 'box', x: 0, y: 1, label: 'A', sub: 'init', scale: 0.6, color: 'slate', desc: 'First commit on main.' },
              { id: 'b', kind: 'box', x: 2.2, y: 1, label: 'B', sub: 'add API', scale: 0.6, color: 'slate', desc: 'The commit the feature branch was created from: their **merge base**.' },
              { id: 'c', kind: 'box', x: 3.6, y: 3.6, label: 'C', sub: 'cart model', scale: 0.6, color: 'blue', appear: 1, vanish: 4, desc: 'Your first commit on `feature/cart`. Its parent is B.' },
              { id: 'd', kind: 'box', x: 5.8, y: 3.6, label: 'D', sub: 'cart API', scale: 0.6, color: 'blue', appear: 1, vanish: 4, desc: 'Your second commit on the feature branch.' },
              { id: 'e', kind: 'box', x: 4.4, y: 1, label: 'E', sub: 'teammate fix', scale: 0.6, color: 'slate', appear: 2, desc: 'A teammate merged a fix to main while you worked. Now the branches have diverged.' },
              { id: 'm', kind: 'box', x: 8.2, y: 1.6, label: 'M', sub: 'merge commit', scale: 0.6, color: 'purple', appear: 3, vanish: 4, desc: 'A merge commit with **two parents** (E and D). History shows exactly when and how the branch joined.' },
              { id: 'c2', kind: 'box', x: 6.6, y: 1, label: 'C′', sub: 'replayed', scale: 0.6, color: 'green', appear: 4, desc: 'A **new** commit with the same change as C but parent E and a different ID. The old C is abandoned.' },
              { id: 'd2', kind: 'box', x: 8.8, y: 1, label: 'D′', sub: 'replayed', scale: 0.6, color: 'green', appear: 4, desc: 'The replayed D. main can now fast-forward to here: a straight line, no merge commit.' },
            ],
            edges: [
              { from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'd' }, { from: 'b', to: 'e' },
              { from: 'e', to: 'm' }, { from: 'd', to: 'm' }, { from: 'e', to: 'c2' }, { from: 'c2', to: 'd2' },
            ],
            steps: [
              { title: 'Start a branch', text: '`main` points at B. `git switch -c feature/cart` creates a second pointer at the same commit.', focus: ['a', 'b'], badges: [{ node: 'b', text: 'main · feature', tone: 'info' }] },
              { title: 'Commit on the branch', text: 'You commit C and D. Only the `feature/cart` pointer moves; `main` stays at B.', focus: ['b', 'c', 'd'], flows: [{ from: 'b', to: 'c' }, { from: 'c', to: 'd' }], badges: [{ node: 'd', text: 'feature', tone: 'info' }, { node: 'b', text: 'main', tone: 'info' }] },
              { title: 'main moves on', text: 'A teammate merges E into main. The two lines have **diverged** from their merge base B.', focus: ['b', 'e', 'd'], flows: [{ from: 'b', to: 'e' }], badges: [{ node: 'e', text: 'main', tone: 'info' }, { node: 'd', text: 'feature', tone: 'info' }] },
              { title: 'Option 1: merge', text: '`git merge feature/cart` on main creates M with two parents. Nothing is rewritten; the branch shape stays visible forever.', focus: ['e', 'd', 'm'], flows: [{ from: 'e', to: 'm' }, { from: 'd', to: 'm' }], badges: [{ node: 'm', text: 'main', tone: 'good' }] },
              { title: 'Option 2: rebase', text: '`git rebase main` on the feature branch replays C and D on top of E as **new** commits C′ and D′. Then main fast-forwards. One straight line.', focus: ['e', 'c2', 'd2'], flows: [{ from: 'e', to: 'c2', label: 'replay', color: 'green' }, { from: 'c2', to: 'd2', label: 'replay', color: 'green' }], badges: [{ node: 'd2', text: 'main · feature', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: 'Merge', points: ['Non-destructive: never rewrites commits', 'Safe on shared branches', 'History shows real parallel work', 'Many merge commits can clutter `git log`'] },
            { title: 'Rebase', points: ['Linear, easy-to-read history', 'Rewrites commit IDs', 'Great for updating **your own** branch before a PR', 'Never rebase commits others have pulled (needs force-push)'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'Golden rule: rebase your private branch freely; never rebase a branch others are working on. When you must force-push your own branch, use `git push --force-with-lease`, which refuses if someone else pushed meanwhile.' },
        { type: 'h', text: 'Conflict resolution' },
        { type: 'p', text: 'A **conflict** happens when both sides changed the same lines (or one deleted a file the other edited). Git cannot guess, so it pauses and writes both versions into the file between markers. You edit the file to the correct final content, remove the markers, `git add` it, and continue. Small, frequent merges mean small, easy conflicts.' },
        { type: 'code', lang: 'text', title: 'what a conflict looks like', code: `
$ git merge feature/cart
CONFLICT (content): Merge conflict in config.py

<<<<<<< HEAD                 (your current branch: main)
TIMEOUT_SECONDS = 30
=======
TIMEOUT_SECONDS = 10
>>>>>>> feature/cart          (the branch being merged)

# fix the file by hand, then:
$ git add config.py && git merge --continue     # (or git rebase --continue)
# give up and go back:  git merge --abort` },
        { type: 'h', text: 'Cherry-pick' },
        { type: 'p', text: '`git cherry-pick <sha>` copies one specific commit onto your current branch as a new commit. Typical use: a bug fix landed on `main` and you need the same fix on `release/2.3` without bringing everything else along.' },
        { type: 'code', lang: 'bash', title: 'backport a fix', code: `
git switch release/2.3
git cherry-pick 9f8e7d6          # apply just that commit here
git cherry-pick -x 9f8e7d6       # -x adds "(cherry picked from ...)" to the message for traceability` },
        { type: 'h', text: 'Stash' },
        { type: 'p', text: '`git stash` shelves your uncommitted changes and gives you a clean working directory, for example to switch branches for an urgent fix. `git stash pop` brings them back. Stashes are easy to forget, so for anything longer than a few minutes, a WIP commit on a branch is safer.' },
        { type: 'code', lang: 'bash', title: 'stash', code: `
git stash push -m "half-done cart refactor"   # shelve (add -u to include untracked files)
git switch main && git switch -c hotfix/login # do the urgent thing
git switch feature/cart && git stash pop      # restore and drop from the stash list
git stash list                                # see what is shelved` },
        { type: 'h', text: 'Reset vs revert' },
        { type: 'p', text: 'Both “undo”, but very differently. **`git reset`** moves the current branch pointer back to an earlier commit, effectively erasing later commits from that branch (rewrites history; only for local, unpushed work). **`git revert`** creates a **new** commit that applies the exact opposite of an old one, so history is preserved: the right way to undo something already on a shared branch.' },
        {
          type: 'table',
          head: ['Command', 'What moves', 'Your changes', 'Use for'],
          rows: [
            ['`git reset --soft HEAD~1`', 'Branch pointer back 1', 'Kept, still staged', 'Redo the last commit message or contents'],
            ['`git reset --mixed HEAD~1` (default)', 'Branch pointer back 1', 'Kept, unstaged', 'Re-split a commit'],
            ['`git reset --hard HEAD~1`', 'Branch pointer back 1', '**Deleted**', 'Throw away local work (careful!)'],
            ['`git revert <sha>`', 'Nothing rewritten; new commit added', 'Untouched', 'Undo a bad change already pushed to `main`'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Lost something after a bad reset? `git reflog` lists every position HEAD has been at, so you can `git reset --hard <old-sha>` back to it. Commits are rarely truly gone for ~30 days.' },
      ],
    },
    {
      title: 'Branching strategies',
      subtopics: ['GitFlow', 'GitHub Flow', 'Trunk-based development', 'Release branches'],
      blocks: [
        { type: 'p', text: 'A branching strategy is a team agreement about which branches exist, how long they live, and how code reaches production. The trend is clear: **shorter-lived branches** mean fewer conflicts, faster feedback and better DORA metrics.' },
        {
          type: 'table',
          head: ['Strategy', 'Branches', 'Release style', 'Best for'],
          rows: [
            ['**GitFlow**', '`main`, `develop`, `feature/*`, `release/*`, `hotfix/*`', 'Scheduled versioned releases', 'Installed/shipped software, mobile apps, multiple supported versions'],
            ['**GitHub Flow**', '`main` + short feature branches', 'Deploy from `main` after each merged PR', 'Web apps and services with CI/CD'],
            ['**Trunk-based**', 'Everyone commits to `main` (trunk) directly or via tiny branches < 1 day', 'Continuous; unfinished work hidden behind feature flags', 'High-performing teams, continuous deployment'],
          ],
        },
        { type: 'h', text: 'GitFlow' },
        { type: 'p', text: '**GitFlow** (2010) uses two long-lived branches: `main` holds released code and `develop` collects finished features. Features branch from `develop`; when it is time to release, a `release/x.y` branch is cut, stabilised and merged into both `main` (tagged) and `develop`; urgent fixes branch from `main` as `hotfix/*`. It is structured but heavy: long-lived branches drift apart, producing painful merges. Its own author now recommends simpler flows for web apps.' },
        { type: 'h', text: 'GitHub Flow' },
        { type: 'p', text: '**GitHub Flow** is minimal: `main` is always deployable; create a branch, push commits, open a pull request, get review and green CI, merge, deploy. That is the whole process. It works well whenever you deploy continuously and only run one version in production.' },
        { type: 'h', text: 'Trunk-based development' },
        { type: 'p', text: 'In **trunk-based development** everyone integrates into `main` (the trunk) at least daily, using very short-lived branches or direct commits. Incomplete features are merged but switched off with **feature flags**, so integration never waits for a feature to be finished. It requires strong automated tests and CI, and it is the practice most associated with elite DORA performance.' },
        { type: 'code', lang: 'python', title: 'feature flag: merge now, release later', code: `
if flags.enabled("new_checkout", user_id=user.id):   # off in prod, on for the team
    return new_checkout(cart)
return legacy_checkout(cart)` },
        { type: 'h', text: 'Release branches' },
        { type: 'p', text: 'A **release branch** (`release/2.3`) is cut from `main` when preparing a version. Only bug fixes go into it (often cherry-picked from `main`), while new features keep flowing into `main`. It lets you stabilise and support an old version (e.g. a mobile app still in the store, or an enterprise customer on 2.3) without freezing development.' },
      ],
    },
    {
      title: 'Collaboration',
      subtopics: ['Pull / merge requests', 'Code review', 'Branch protection', 'CODEOWNERS'],
      blocks: [
        { type: 'p', text: 'Git itself has no concept of review. Hosting platforms add a workflow on top: propose a change, run automated checks, discuss, approve, merge. Configured well, this is your main quality gate and audit trail.' },
        { type: 'h', text: 'Pull / merge requests' },
        { type: 'p', text: 'A **pull request** (PR, GitHub/Bitbucket) or **merge request** (MR, GitLab) asks to merge one branch into another. It shows the diff, runs CI checks on it, and holds the conversation. Good PRs are **small** (ideally < 400 lines), focused on one change, and have a description explaining *why*, how it was tested, and any rollout risk.' },
        {
          type: 'iso',
          scene: {
            title: 'A pull request into a protected main',
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 2.2, label: 'Developer', desc: 'Pushes a feature branch and opens a PR into `main`.' },
              { id: 'pr', kind: 'doc', x: 2.6, y: 2.2, label: 'Pull request', sub: '#481 feature/cart', color: 'blue', desc: 'The diff, description, CI results and review discussion in one place.' },
              { id: 'ci', kind: 'pipeline', x: 5.4, y: 0, label: 'CI checks', sub: 'lint · test · scan', color: 'purple', desc: 'Required status checks. Branch protection blocks merging until they pass.' },
              { id: 'rev', kind: 'user', x: 5.4, y: 4.4, label: 'Code owner', sub: '@payments-team', color: 'teal', desc: 'Automatically requested by CODEOWNERS because the PR touches `src/payments/`. Their approval is required.' },
              { id: 'main', kind: 'lock', x: 7.6, y: 2.2, label: 'main', sub: 'protected', color: 'green', desc: 'Branch protection: no direct pushes, no force-push, require PR + approvals + passing checks + up-to-date branch.' },
              { id: 'prod', kind: 'server', x: 10, y: 2.2, label: 'Production', appear: 5, desc: 'The CD pipeline deploys every merge to main.' },
            ],
            edges: [{ from: 'dev', to: 'pr' }, { from: 'pr', to: 'ci' }, { from: 'pr', to: 'rev' }, { from: 'pr', to: 'main' }, { from: 'main', to: 'prod' }],
            steps: [
              { title: 'Direct push blocked', text: 'The developer tries `git push origin main`. Branch protection rejects it: changes to main must go through a PR.', focus: ['dev', 'main'], flows: [{ from: 'dev', to: 'main', label: 'push main', color: 'red' }], badges: [{ node: 'main', text: 'rejected', tone: 'bad' }] },
              { title: 'Open a PR', text: 'They push `feature/cart` and open PR #481 with a description of what and why.', focus: ['dev', 'pr'], flows: [{ from: 'dev', to: 'pr', label: 'open PR' }] },
              { title: 'Checks and reviewers', text: 'CI starts automatically. CODEOWNERS sees `src/payments/` changed and requests the payments team.', focus: ['pr', 'ci', 'rev'], flows: [{ from: 'pr', to: 'ci', label: 'run' }, { from: 'pr', to: 'rev', label: 'review req' }] },
              { title: 'A check fails', text: 'A unit test fails. The merge button stays disabled. The developer pushes a fix; CI re-runs and goes green.', focus: ['ci', 'pr'], flows: [{ from: 'ci', to: 'pr', label: 'test ✗', color: 'red' }, { from: 'ci', to: 'pr', label: 're-run ✓', color: 'green' }], badges: [{ node: 'ci', text: 'green', tone: 'good' }] },
              { title: 'Approve and merge', text: 'The code owner approves. All rules satisfied: the PR is squash-merged into main.', focus: ['rev', 'pr', 'main'], flows: [{ from: 'rev', to: 'pr', label: 'approve', color: 'green' }, { from: 'pr', to: 'main', label: 'merge', color: 'green' }], badges: [{ node: 'main', text: '+1 commit', tone: 'good' }] },
              { title: 'Deploy', text: 'The merge triggers the CD pipeline. The full audit trail (who wrote, who approved, which checks ran) lives on the PR.', focus: ['main', 'prod'], flows: [{ from: 'main', to: 'prod', label: 'deploy', color: 'green' }], badges: [{ node: 'prod', text: 'live', tone: 'good' }] },
            ],
          },
        },
        { type: 'h', text: 'Code review' },
        { type: 'p', text: 'Code review catches bugs, spreads knowledge and keeps the codebase consistent. Let machines handle style (formatters, linters in CI) so humans focus on correctness, design, security, tests and operability: “What happens when this fails? Is it logged? Is the migration backward compatible?” Review promptly (within hours), comment on the code not the person, and mark nits as optional.' },
        { type: 'h', text: 'Branch protection' },
        { type: 'p', text: '**Branch protection rules** (GitHub “rulesets”, GitLab “protected branches”) enforce the process on important branches: require a PR, N approvals, passing status checks, an up-to-date branch, signed commits or linear history; and block force-pushes and deletion. They turn “please don’t push to main” into something the platform guarantees, which auditors (SOC 2, ISO 27001) also ask for.' },
        { type: 'h', text: 'CODEOWNERS' },
        { type: 'p', text: 'A `CODEOWNERS` file maps paths to the people or teams responsible for them. The platform auto-requests their review on PRs touching those paths and, with branch protection, can **require** their approval. The last matching pattern wins.' },
        { type: 'code', lang: 'text', title: '.github/CODEOWNERS', code: `
# default owners for everything
*                       @acme/backend
# specific areas (later lines override earlier ones)
/src/payments/          @acme/payments-team
/terraform/             @acme/platform
/.github/workflows/     @acme/platform @acme/security
*.sql                   @acme/dba` },
      ],
    },
    {
      title: 'Hosting platforms',
      subtopics: ['GitHub', 'GitLab', 'Bitbucket'],
      blocks: [
        { type: 'p', text: 'Git is decentralised, but teams need a central place to host repos, review code and run CI. The three big platforms offer the same core (repos, PR/MRs, issues, CI, permissions); they differ in ecosystem and hosting options.' },
        {
          type: 'compare',
          items: [
            { title: 'GitHub', points: ['Largest community and open-source home', '**GitHub Actions** for CI/CD with a huge marketplace', 'Copilot, Dependabot, code scanning, Codespaces', 'GitHub Enterprise Server for self-hosting'] },
            { title: 'GitLab', points: ['All-in-one DevOps platform: repo, CI, registry, security, issues', '**GitLab CI** (`.gitlab-ci.yml`) is very mature', 'Popular to **self-host** (free Community Edition)', 'Calls PRs “merge requests”'] },
            { title: 'Bitbucket', points: ['Atlassian product: tight Jira and Confluence integration', '**Bitbucket Pipelines** for CI', 'Common in companies already on Jira', 'Cloud and Data Center editions'] },
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Git commands are identical everywhere. What changes when you switch platforms is the CI syntax, the review UI and the permissions model, so learn the concepts (protected branches, required checks, owners) rather than one vendor’s buttons.' },
      ],
    },
    {
      title: 'Conventions',
      subtopics: ['Semantic versioning', 'Conventional commits', 'Tags & releases', 'Git hooks / pre-commit'],
      blocks: [
        { type: 'p', text: 'Conventions make history readable by both humans and tools. When commit messages and versions follow a standard, changelogs, version bumps and release notes can be generated automatically.' },
        { type: 'h', text: 'Semantic versioning' },
        { type: 'p', text: '**SemVer** versions look like `MAJOR.MINOR.PATCH`, e.g. `2.4.1`. Bump **PATCH** for backward-compatible bug fixes, **MINOR** for backward-compatible new features, **MAJOR** for breaking changes. Pre-releases add a suffix (`3.0.0-rc.1`). `0.x` versions promise nothing. This is a promise to your users: dependency ranges like `^2.4.1` (“any 2.x ≥ 2.4.1”) rely on it.' },
        { type: 'h', text: 'Conventional commits' },
        { type: 'p', text: '**Conventional Commits** is a message format: `type(scope): description`. Types include `feat` (new feature → minor bump), `fix` (bug fix → patch bump), `docs`, `refactor`, `test`, `chore`, `ci`. A `!` or a `BREAKING CHANGE:` footer means a major bump. Tools like semantic-release or release-please read these to compute the next version and write the changelog.' },
        { type: 'code', lang: 'text', title: 'conventional commit messages', code: `
feat(cart): allow saving cart for later          -> 2.4.1 -> 2.5.0
fix(payments): retry on gateway timeout          -> 2.5.0 -> 2.5.1
docs: explain local setup
feat(api)!: remove v1 orders endpoint            -> 2.5.1 -> 3.0.0

BREAKING CHANGE: clients must use /v2/orders` },
        { type: 'h', text: 'Tags & releases' },
        { type: 'p', text: 'A **tag** is a permanent, named pointer to a commit, typically a version like `v2.5.1`. Unlike branches, tags do not move. Use **annotated** tags (with author, date and message) for releases. Platforms turn tags into **releases** with notes and downloadable artifacts, and CI pipelines often trigger a production build when a `v*` tag is pushed.' },
        { type: 'code', lang: 'bash', title: 'tag a release', code: `
git tag -a v2.5.1 -m "Release 2.5.1: payment retries"
git push origin v2.5.1                  # tags are not pushed by default
git describe --tags                     # v2.5.1-3-g9f8e7d6 = 3 commits after v2.5.1
gh release create v2.5.1 --generate-notes   # GitHub release with auto notes` },
        { type: 'h', text: 'Git hooks / pre-commit' },
        { type: 'p', text: '**Git hooks** are scripts Git runs at certain moments: `pre-commit` (before a commit is created), `commit-msg` (validate the message), `pre-push`, and server-side hooks. If a hook exits non-zero, the action is aborted. Hooks live in `.git/hooks` and are not shared by default, so teams use the **pre-commit** framework: a committed `.pre-commit-config.yaml` that installs the same checks (formatters, linters, secret scanners) for everyone. Run the same checks in CI too, because local hooks can be skipped with `--no-verify`.' },
        {
          type: 'iso',
          scene: {
            title: 'pre-commit stops a leaked secret',
            nodes: [
              { id: 'dev', kind: 'user', x: 0, y: 2, label: 'Developer', desc: 'Runs `git commit`. Accidentally staged a file containing an AWS key.' },
              { id: 'hook', kind: 'firewall', x: 2.6, y: 2, label: 'pre-commit', sub: 'hook', color: 'orange', desc: 'Runs automatically before the commit is created. Any failing check aborts the commit.' },
              { id: 'fmt', kind: 'tool', x: 5.2, y: 0.2, label: 'formatter', sub: 'black / prettier', desc: 'Re-formats staged files. If it changed anything, you re-add and commit again.' },
              { id: 'sec', kind: 'lock', x: 5.2, y: 3.8, label: 'secret scan', sub: 'gitleaks', color: 'red', desc: 'Scans the staged diff for keys, tokens and passwords.' },
              { id: 'repo', kind: 'db', x: 8.6, y: 1.2, label: 'Local repo', desc: 'The commit is only written here if every hook passes.' },
            ],
            edges: [{ from: 'dev', to: 'hook' }, { from: 'hook', to: 'fmt' }, { from: 'hook', to: 'sec' }, { from: 'hook', to: 'repo' }],
            steps: [
              { title: 'git commit', text: 'The developer commits. Before anything is written, Git runs the `pre-commit` hook.', focus: ['dev', 'hook'], flows: [{ from: 'dev', to: 'hook', label: 'git commit' }] },
              { title: 'Format check', text: 'The formatter runs on staged files only. Everything is already formatted: pass.', focus: ['hook', 'fmt'], flows: [{ from: 'hook', to: 'fmt', label: 'staged files' }], badges: [{ node: 'fmt', text: 'pass', tone: 'good' }] },
              { title: 'Secret found', text: 'gitleaks finds `AKIA...` in `config.py`. The hook exits non-zero.', focus: ['hook', 'sec'], flows: [{ from: 'hook', to: 'sec', label: 'diff' }], badges: [{ node: 'sec', text: 'AWS key!', tone: 'bad' }] },
              { title: 'Commit aborted', text: 'No commit is created, so the secret never enters history (where it would be very hard to remove).', focus: ['hook', 'repo'], down: ['repo'], badges: [{ node: 'hook', text: 'exit 1', tone: 'bad' }] },
              { title: 'Fix and retry', text: 'The key moves to an environment variable. All hooks pass and the commit is written.', focus: ['dev', 'hook', 'repo'], flows: [{ from: 'dev', to: 'hook', label: 'retry' }, { from: 'hook', to: 'repo', label: 'commit', color: 'green' }], badges: [{ node: 'repo', text: 'committed', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'yaml', title: '.pre-commit-config.yaml', code: `
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.6.0
    hooks: [{id: trailing-whitespace}, {id: check-yaml}, {id: check-added-large-files}]
  - repo: https://github.com/psf/black
    rev: 24.4.2
    hooks: [{id: black}]
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.18.4
    hooks: [{id: gitleaks}]
# install once per clone:  pip install pre-commit && pre-commit install` },
      ],
    },
    {
      title: 'Repo strategy',
      optional: true,
      subtopics: ['Monorepo vs polyrepo', 'Git submodules'],
      blocks: [
        { type: 'p', text: 'How you split code across repositories affects CI, ownership, dependency updates and how easy cross-cutting changes are. There is no universal answer; there are trade-offs.' },
        { type: 'h', text: 'Monorepo vs polyrepo' },
        {
          type: 'compare',
          items: [
            { title: 'Monorepo (one repo, many projects)', points: ['One PR can change a library and all its users atomically', 'Shared tooling, one version of each dependency', 'Easy code discovery and refactoring', 'Needs smart CI that builds only what changed (Bazel, Nx, Turborepo)', 'Used by Google, Meta, many startups'] },
            { title: 'Polyrepo (one repo per service)', points: ['Clear ownership and independent release cycles', 'Simple, fast CI per repo', 'Fine-grained access control', 'Cross-repo changes need many coordinated PRs', 'Shared code travels as versioned packages'] },
          ],
        },
        { type: 'h', text: 'Git submodules' },
        { type: 'p', text: 'A **submodule** embeds another Git repository inside yours at a **pinned commit**. Your repo stores only the URL and the commit ID, not the files. It is useful for vendoring a shared library or Terraform modules at an exact version, but it is famously awkward: clones need `--recurse-submodules`, and updating means committing a new pointer. Package managers or Terraform module registries are often simpler.' },
        { type: 'code', lang: 'bash', title: 'submodules in practice', code: `
git submodule add https://github.com/acme/tf-modules infra/modules   # pin current commit
git clone --recurse-submodules git@github.com:acme/shop.git          # clone with submodules
git submodule update --init --recursive                              # if you forgot
cd infra/modules && git checkout v1.4.0 && cd - && git commit -am "chore: bump tf-modules to v1.4.0"` },
      ],
    },
  ],
  sde: [
    'Keep branches short-lived (hours to a couple of days): `git pull --rebase origin main` daily, open small PRs, and merge often to avoid painful conflicts.',
    'Write PR descriptions with *why*, how you tested, and rollout/rollback notes; use conventional commit titles so changelogs and versions are generated for you.',
    'Use `git revert` (never `reset` + force-push) to undo a bad change on `main` during an incident; it is fast, safe and leaves an audit trail.',
    'Use `git log -p`, `git blame` and `git bisect` to find which commit introduced a bug, and link that commit in the incident ticket. (`git bisect` binary-searches history: mark one commit good and one bad, test the midpoint Git checks out, and repeat until it names the first bad commit; `git bisect run ./test.sh` automates it.)',
    'Install the repo’s `pre-commit` hooks so formatting, linting and secret scanning happen before you push, not as red CI on your PR.',
    'Add yourself or your team to `CODEOWNERS` for the code you own, and ask for branch protection with required checks on `main` and release branches.',
    'Backport fixes to supported release branches with `git cherry-pick -x`, and tag releases with annotated SemVer tags that CI can build from.',
  ],
  project: 'Simulate a team flow: feature branches, PRs with review, protected main, tagged release.',
  tools: 'Git, GitHub, pre-commit',
};

export default chapter;
