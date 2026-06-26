# plus-ui AI Coding Guide

This is the project-level instruction entry for Codex and other AI coding agents.
Keep it short. Put long framework notes, prompt examples, and task-specific workflows in `.codex/skills/frontend-crud-coding/references/`.

## Change Control

- Do not modify `AGENTS.md` unless the user explicitly asks for the change or explicitly approves the proposed change in the current conversation.
- If a task would benefit from changing `AGENTS.md`, propose the exact intent first and wait for user approval.
- Do not silently remove or rewrite the skill references, prompt templates, validation rules, or future planning notes in this file.

## Project Facts

- This repository is the 6.X RuoYi-Vue-Plus frontend workspace.
- Do not assume a local backend source checkout exists. If backend details are needed, use the Swagger/OpenAPI contract or explicit endpoint details supplied for the task.
- RuoYi.Net contract notes live in `.codex/skills/frontend-crud-coding/references/ruoyi-net-api-contract.md`; use them only when the task explicitly confirms that contract.
- Unconfirmed Plus-only API areas such as old client management, message push, OSS, workflow, AI modules, and legacy social/client endpoints are not backend references. Do not restore or copy them unless the user confirms a backend contract.
- Current company SSO/OAuth/workspace code exists under `src/api/oauth`, `src/api/sso`, `src/views/login`, `src/views/sso`, and `src/views/workspace`; maintain it by reading nearby real code, but do not infer new endpoints or schemas from it without Swagger/OpenAPI or explicit backend details.
- The current frontend stack is Vue 3, TypeScript, Element Plus, Vite, Pinia, Vue Router, axios, oxlint, and oxfmt.
- Package management follows the repository 6.X requirement: use `pnpm`; keep `pnpm-lock.yaml` as the dependency lock file, and do not keep npm or yarn lock files for this project.
- Source code lives mainly in `src/views`, `src/api`, `src/components`, `src/utils`, `src/plugins`, `src/router`, `src/store`, and `src/hooks`.
- The project-local frontend skill is `.codex/skills/frontend-crud-coding`.
- Prefer `$frontend-crud-coding` for frontend work in this repo. Its main references are `.codex/skills/frontend-crud-coding/references/frontend.md` and `.codex/skills/frontend-crud-coding/references/examples.md`.
- HYN component summary lives in `HYN_COMPONENT_SYSTEM.md`; detailed AI coding rules live in `.codex/skills/frontend-crud-coding/references/hyn-components.md` and should be loaded only for HYN, large-data table/tree, entity picker, or HYN component work.
- HYN source root is `src/components/Hyn`. Public HYN components live at `src/components/Hyn/HynXxx/index.vue`, and the only public HYN type import entry is `@/components/Hyn/types`.
- Public HYN components are auto-imported on demand by Vite. Do not add page-level default imports for `HynTable`, `HynDialog`, `HynForm`, `HynCronExpression`, `HynVirtualTable`, `HynVirtualTreeTable`, `HynTableDialog`, `HynRemoteSelect`, or `HynEntityPicker`.
- For backend API contract discovery, prefer `$swagger-skill` when a Swagger/OpenAPI URL or exported JSON is available. If the skill is missing locally, install it with `skillhub install swagger-skill --dir .codex/skills`.
- Local official 6.X docs mirror entry: `.codex/skills/frontend-crud-coding/references/official-plus-ui-docs.md`.
- Do not restore the old 5.X `.agents/skills/frontend-crud-coding` or 5.X local docs mirror into this branch.
- If a task spans backend and frontend in a RuoYi Plus backend repository, prefer `$ruoyi-plus-ai-coding` in that backend repo. Frontend implementation still depends on the confirmed API contract, not on the backend technology stack.

## Work Rules

- Inspect the repository before editing. Read nearby modules before creating new patterns.
- Before starting work that depends on upstream code, run `git fetch origin future/6.X` and confirm whether the current branch is behind. If the working tree is dirty, do not pull or switch destructively; preserve changes with an explicit stash or ask before risky operations.
- Keep changes minimal and directly related to the request.
- Minimal changes must not preserve bad architecture boundaries. When a task explicitly touches component systems, auto-import, public APIs, generated templates, or long-term maintainability, prioritize clear long-term boundaries, maintainability, and performance over the smallest diff.
- Do not keep wrong paths, duplicate public entries, implicit internal APIs, polluted generator examples, or known future migration traps for short-term compatibility. If temporary compatibility is unavoidable, document the removal condition and owner-facing reason.
- Match existing page, API, type, permission, dict, route, hook, and component style.
- If personal or global instructions conflict with this file, follow this project file for repository work. Do not refactor existing local patterns only to satisfy a personal preference, such as replacing established hook default parameters.
- When evidence shows a backend, gateway, proxy, or API contract defect, do not mask it with frontend workarounds unless the user explicitly asks for a temporary compatibility layer. Report the exact evidence instead: request URL and method, response status, response body or headers, expected behavior, actual behavior, and the backend change to request.
- Treat the confirmed Swagger/OpenAPI schema or user-provided response sample as the only API contract. Do not invent compatibility for alternate response wrappers, field names, endpoint paths, enum values, pagination shapes, or upload parameter names.
- If the Swagger/OpenAPI schema is incomplete, first ask the user for the exact request/response sample or permission to verify with a real call. Do not infer missing shapes from neighboring endpoints, old Plus modules, existing frontend adapters, or personal assumptions.
- Do not add fallback parsing such as accepting both `data` and top-level rows, both `id` and `appId`, both camelCase and PascalCase, or both array and object responses unless the confirmed contract explicitly includes those variants or the user explicitly requests temporary compatibility.
- If a response adapter is necessary, validate only the confirmed shape and raise an explicit error when it differs. The error must include the endpoint, method, expected shape, and actual response summary so the user can coordinate the backend fix.
- Avoid wording such as "兼容" or "fallback" in implementation plans unless the user asked for compatibility. When temporary compatibility is truly required, document the removal condition and owner-facing reason before coding it.
- TypeScript runs with `strict: true`, but this project intentionally relaxes `noImplicitAny`, `strictNullChecks`, and `strictFunctionTypes` in `tsconfig.json`.
- Do not introduce `any` in new code unless an existing framework utility, legacy type, dictionary helper, or date-range `params` shape genuinely requires it and no safer local type is practical. Prefer explicit interfaces, generics, `unknown`, or narrowed existing project types.
- 本项目注释语言规则覆盖个人默认规则：必要注释必须使用中文。所有导出函数、组合式函数、store action、API 封装、工具函数，以及非平凡的本地辅助函数，都必须包含必要注释，说明用途以及不明显的参数、返回值、副作用、业务约束或失败行为；不要给简单回调或命名和类型已经足够清晰的代码添加重复注释，遇到只能复述代码的注释时优先改进命名和类型。
- TS/Vue 注释工程规则见 `.codex/skills/frontend-crud-coding/references/commenting.md`。修改导出符号、公共类型、API 字段或 HYN 公共边界前必须读取该文件；不确定的接口语义不得猜测，先标记为契约待确认。
- Do not add unit tests by default. Run existing validation commands after code changes when relevant.
- Do not create commits unless explicitly asked.
- 自动化或人工验证默认不使用 Edge 浏览器；使用 Codex 内置浏览器或 Google Chrome。这不改变 `browserslist` 中的 Edge 兼容目标。
- 每次用 `$swagger-skill` 获取 `swagger.json` 时，先把本次任务需要的 JSON 副本保存到 `.codex/tmp/` 或其他明确临时路径，后续读取本地副本。任务结束只删除本次由 AI 创建的临时副本，不删除用户提供的 Swagger/OpenAPI 文件。
- 新增的全局Hyn组件必须写相关组件文档，参照已有的组件文档完善

## Reference Reading Policy

- Default frontend reference order: read `.codex/skills/frontend-crud-coding/references/frontend.md`, then nearby real source code, then relevant `gen/*.vm` templates when creating a standard generated-style page.
- For interface-driven work, first load the confirmed Swagger/OpenAPI URL or JSON with `$swagger-skill`, then implement API/types/pages with `$frontend-crud-coding`. If Swagger is unreachable or incomplete, report the exact failure and ask for an exported JSON file or missing request/response details.
- Use the local official 6.X docs mirror only when `frontend.md` and current source code do not settle the framework detail, when the user asks for official/factual basis, or when the task changes or debugs shared framework behavior.
- Routine business CRUD fields, API adapters, types, page layout adjustments, and hook usage should not load the official docs mirror when `frontend.md` and nearby source code are enough.
- Typical official-doc triggers: route/menu/cache behavior, permission or role rendering, request/download/encryption/repeat-submit behavior, component props or events, dictionary/parameter/icon/exception/content-copy edge cases, and changes to shared framework utilities.
- When official docs are needed, start from `.codex/skills/frontend-crud-coding/references/official-plus-ui-docs.md`, load only the matching file under `plus-ui-docs/6.X/`, then verify against current branch source code. If docs and source conflict, current source code wins.
- Common mappings: permissions use `plus-ui-docs/6.X/permissions_use.md`; page/tab cache uses `plus-ui-docs/6.X/page_cache.md`; route behavior uses `plus-ui-docs/6.X/router_use.md`; request/download behavior uses `plus-ui-docs/6.X/request_process.md`; component details use `plus-ui-docs/6.X/component_use.md` or `plus-ui-docs/6.X/component_doc.md`.

## Frontend Conventions

- Pages usually live under `src/views/[module]/[business]/index.vue`.
- API functions usually live under `src/api/[module]/[business]/index.ts`.
- API types usually live beside the API file as `types.ts`.
- Prefer `<script setup name="[RouteName]" lang="ts">` when the page participates in tab cache.
- Keep route `name`, page component `name`, and menu cache configuration consistent.
- After adding a new page that is reached through backend-managed menus, the final handoff must include clear web menu configuration guidance: parent menu, menu name, route path, component path, route name/cache name when relevant, permission prefix or button permissions, icon suggestion, and whether the page should be cached. If the backend menu is not configured yet, explicitly state that the frontend file alone will not make the page appear in the sidebar.
- Use current 6.X utilities and hooks such as `useLoading`, `useFormDialog`, `useSearchReset`, `useSearchToggle`, `useDateRangeQuery`, `useTableSelection`, `useTableSortQuery`, `useHynVirtualTreeTable`, `useTreeCollapsed`, `right-toolbar`, `pagination`, `dict-tag`, `image-upload`, `file-upload`, and `editor`. Before importing a hook, confirm it exists under `src/hooks` or `src/components/Hyn/composables`.
- Use HYN components directly in Vue templates without default component imports. Import HYN types from `@/components/Hyn/types`, adapters from `@/components/Hyn/adapters/*`, HYN composables from `@/components/Hyn/composables/*`, and documented HYN runtime utilities from explicit public entries such as `@/components/Hyn/cron`.
- New public HYN components must be created under `src/components/Hyn/HynXxx/index.vue`, must be covered by the Vite auto-import boundary, must export public types through `@/components/Hyn/types`, and must have matching local component documentation. HYN `internal/`, `renderers/`, and private utility files must not be imported by pages or generator templates.
- Use `AxiosPromise` from `@/utils/api-types` and `PageResult` from `@/api/types`.
- Keep permission strings in the RuoYi format: `[module]:[business]:[action]`.
- Do not hardcode dictionary labels when a system dict exists.
- Keep frontend API adapters aligned with the confirmed backend API contract. Existing RuoYi route prefixes are useful framework references, not mandatory business constraints for company-specific features.
- Keep endpoint details in API adapter files instead of scattering URLs across pages.

## Future Planning

- New OAuth2, DingTalk, company domain account binding, external-user binding, and API-permission mapping work requires a confirmed backend contract. Existing DingTalk scan/login binding and SSO application/workspace code may be maintained from current source; do not add new schemas or endpoints by extrapolating from it.
- Current authentication entry points include username/password/captcha flow in `src/api/login.ts`, `src/views/login.vue`, and `src/store/modules/user.ts`, plus existing DingTalk/OAuth scan and binding code under `src/api/oauth` and `src/views/login/*`. Old Plus social/client modules are not API references for this project unless the user confirms a backend contract.
- For configurable API mapping, prefer a dedicated adapter layer after the backend confirms the contract. A possible future call shape is:

```ts
requestByApiCode('sso:user:query', params)
```

- Treat that call shape as a planning placeholder only. Frontend API mapping is not authorization; the backend must still enforce permissions and API access.
- Interface mapping pages should keep menu, permission, and API binding semantics aligned with RuoYi permission strings and backend authorization rules.

## Code Review

- When the user asks for code review, prefer Alibaba Open Code Review through the local `ocr` CLI.
- Run OCR from this repository root so it reviews the intended Git diff.
- Use:

```powershell
ocr review --audience agent --background "Plus UI 6.X frontend adapted to RuoYi.Net backend"
```

- If OCR cannot reach its configured LLM, report the exact `ocr llm test` result instead of falling back silently.

## Validation

Run the smallest relevant validation after edits:

- Dependency install: `pnpm install --registry=https://registry.npmmirror.com`
- Type check: `pnpm exec vue-tsc --noEmit`
- Lint: `pnpm lint`
- Development build: `pnpm build:dev`
- Production build: `pnpm build:prod`

`package.json` pins the package manager through `packageManager`. If the local shell still resolves an older pnpm, use `corepack pnpm@10.0.0 ...`. If a command cannot run, report the exact reason.

## Local Dev

- Start the full local stack with:

```powershell
powershell -ExecutionPolicy Bypass -File D:\code\start-ruoyi-dev.ps1
```

- Stop the full local stack with:

```powershell
powershell -ExecutionPolicy Bypass -File D:\code\stop-ruoyi-dev.ps1
```

- The official `.env.development` port is `80`; the local stack script overrides frontend dev server to `5173` to avoid privileged port friction on Windows.
- Local script frontend URL: `http://localhost:5173`
- Official frontend default URL: `http://localhost:80`
- Backend default URL is controlled by `.env.development` and the Vite proxy configuration.

## Prompt Templates

Use compact prompts in `AGENTS.md` and keep complete examples in `.codex/skills/frontend-crud-coding/references/examples.md`. Most page work should use Swagger/OpenAPI when a contract URL or JSON exists; only list fields manually when the contract is incomplete.

### Swagger/OpenAPI Work

```text
使用 $swagger-skill 和 $frontend-crud-coding 根据 Swagger/OpenAPI 实现或修改前端。
Swagger/OpenAPI: [swagger.json URL or local JSON path]
模块/业务: [module/business]
页面/API/类型路径: [src/views/...], [src/api/.../index.ts], [src/api/.../types.ts]
目标功能: [列表/搜索/新增/修改/删除/详情/导出/导入/上传/状态切换]
权限前缀: [module:business]
参考页面/API: [existing paths]
不应改变: [behavior, UI, route, permission, or data contract to preserve]
验证命令: [command]
```

### Local Source Work

```text
使用 $frontend-crud-coding [新增/修改/排查] 前端功能。
目标文件: [view/API/types/component/hook paths]
接口契约: [confirmed endpoint list, Swagger/OpenAPI path, or exact request/response shape]
变更目标: [what should change]
参考现有写法: [nearby module paths]
不应改变: [behavior, UI, route, permission, or data contract to preserve]
验证命令: [command]
```

### HYN Boundary Work

```text
使用 $frontend-crud-coding 修改 HYN 组件体系或公共类型边界。
目标: [new component/refactor/auto-import/public types/adapters/composables]
公共组件: [src/components/Hyn/HynXxx/index.vue or none]
内部实现: [internal/renderers/private files that pages must not import]
公共类型入口: @/components/Hyn/types
adapter/composable: [src/components/Hyn/adapters/*, src/components/Hyn/composables/*, or none]
不应改变: [business behavior, visual protocol, API contract]
文档更新: [HYN_COMPONENT_SYSTEM.md, hyn-components.md, local docs page]
验证命令: [pnpm build:dev / pnpm exec vue-tsc --noEmit / pnpm lint]
```

For OAuth2, DingTalk, domain binding, API-permission mapping, route/cache/permission/dict issues, HYN component work, or utility refactors, still use one of the compact shapes above and include the confirmed contract, affected files, reference modules, and validation command.
