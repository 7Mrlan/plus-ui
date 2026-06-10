---
name: gitlab-push
description: Safe one-command GitLab push workflow for this plus-ui / YZL SSO repository. Use when the user asks to push, push to GitLab, 提交并推, 推送, 传到 GitLab, 发到仓库, 上传代码, or wants the current branch sent to the project GitLab remote.
---

# GitLab Push

Use this skill to safely push the current repository state to the project GitLab remote without losing user work.

## Defaults

- Repository root: `D:\code\plus-ui`.
- Preferred remote: `c-sso`.
- Preferred remote URL: `https://gitlab.hynn.com.cn/WebServer/c-sso/CloudOAuthSSOClient.git`.
- Use the current branch by default.
- Never use destructive commands such as `git reset --hard`, `git checkout --`, or force push unless the user explicitly asks for that exact operation.

## Workflow

1. Inspect the repository:
   - Run `git status --short --branch`.
   - Run `git remote -v`.
   - Run `git --no-pager diff --stat`.
   - If `c-sso` is missing or points elsewhere, add or update it to the preferred GitLab URL.
2. Review the worktree:
   - If there are unstaged or staged changes, summarize the changed files and generate a concise commit message draft.
   - Ask the user to confirm before staging or committing uncommitted work.
   - If the worktree is clean, skip commit creation and push the current branch.
3. Validate before push:
   - Run `pnpm exec vue-tsc --noEmit`.
   - Run `pnpm lint`.
   - Run `pnpm build:dev` when the diff touches shared UI, styles, build config, environment config, route framework behavior, or many files.
   - If validation fails, report the exact failing command and do not push unless the user explicitly asks to push despite failures.
4. Commit confirmed changes:
   - Use `git add -A` only after the user confirms the generated commit message and file scope.
   - Use `git commit -m "<message>"`.
   - Do not amend, squash, or rewrite history unless explicitly requested.
5. Push:
   - Run `git push -u c-sso <current-branch>`.
   - If the push fails due to authentication, report the exact Git error and stop.
   - If the branch is a protected base branch such as `main`, `master`, or `future/6.X`, ask before pushing directly.

## Final Response

Report:

- The branch pushed.
- The remote URL.
- The commit hash when a commit was created.
- Validation commands that passed or failed.
- Any remaining uncommitted files, if present.
