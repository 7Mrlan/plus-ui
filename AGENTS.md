# plus-ui AI Coding Guide

This is the project-level instruction entry for Codex and other AI coding agents.
Keep it short. Put long framework notes in `.codex/skills/frontend-crud-coding/references/`.

## Change Control

- Do not modify `AGENTS.md` unless the user explicitly asks for the change or explicitly approves the proposed change in the current conversation.
- If a task would benefit from changing `AGENTS.md`, propose the exact intent first and wait for user approval.
- Do not silently remove or rewrite the skill references, prompt templates, validation rules, or future planning notes in this file.

## Project Facts

- This repository is the 6.X RuoYi-Vue-Plus frontend workspace.
- Do not assume a local backend source checkout exists. If backend details are needed, use the Swagger/OpenAPI contract or explicit endpoint details supplied for the task.
- RuoYi.Net contract notes live in `.codex/skills/frontend-crud-coding/references/ruoyi-net-api-contract.md`; use them only when the task explicitly confirms that contract.
- Plus-only client management, social binding/login callback, message push, OSS, workflow, and AI modules are not currently confirmed backend contracts. Do not preserve, reintroduce, or use their API calls as references unless the user confirms a new backend contract.
- The current frontend stack is Vue 3, TypeScript, Element Plus, Vite, Pinia, Vue Router, axios, oxlint, and oxfmt.
- Package management follows the repository 6.X requirement: use `pnpm`; keep `pnpm-lock.yaml` as the dependency lock file, and do not keep npm or yarn lock files for this project.
- Source code lives mainly in `src/views`, `src/api`, `src/components`, `src/utils`, `src/plugins`, `src/router`, `src/store`, and `src/hooks`.
- The project-local frontend skill is `.codex/skills/frontend-crud-coding`.
- Prefer `$frontend-crud-coding` for frontend work in this repo. Its main references are `.codex/skills/frontend-crud-coding/references/frontend.md` and `.codex/skills/frontend-crud-coding/references/examples.md`.
- HYN component summary lives in `HYN_COMPONENT_SYSTEM.md`; detailed AI coding rules live in `.codex/skills/frontend-crud-coding/references/hyn-components.md` and should be loaded only for HYN, large-data table/tree, entity picker, or HYN component work.
- For backend API contract discovery, prefer `$swagger-skill` when a Swagger/OpenAPI URL or exported JSON is available. If the skill is missing locally, install it with `skillhub install swagger-skill --dir .codex/skills`.
- Local official 6.X docs mirror entry: `.codex/skills/frontend-crud-coding/references/official-plus-ui-docs.md`.
- Do not restore the old 5.X `.agents/skills/frontend-crud-coding` or 5.X local docs mirror into this branch.
- If a task spans backend and frontend in a RuoYi Plus backend repository, prefer `$ruoyi-plus-ai-coding` in that backend repo. Frontend implementation still depends on the confirmed API contract, not on the backend technology stack.

## Work Rules

- Inspect the repository before editing. Read nearby modules before creating new patterns.
- Before starting work that depends on upstream code, run `git fetch origin future/6.X` and confirm whether the current branch is behind. If the working tree is dirty, do not pull or switch destructively; preserve changes with an explicit stash or ask before risky operations.
- Keep changes minimal and directly related to the request.
- Match existing page, API, type, permission, dict, route, hook, and component style.
- When evidence shows a backend, gateway, proxy, or API contract defect, do not mask it with frontend workarounds unless the user explicitly asks for a temporary compatibility layer. Report the exact evidence instead: request URL and method, response status, response body or headers, expected behavior, actual behavior, and the backend change to request.
- TypeScript runs with `strict: true`, but this project intentionally relaxes `noImplicitAny`, `strictNullChecks`, and `strictFunctionTypes` in `tsconfig.json`.
- Do not introduce `any` in new code unless an existing framework utility, legacy type, dictionary helper, or date-range `params` shape genuinely requires it and no safer local type is practical. Prefer explicit interfaces, generics, `unknown`, or narrowed existing project types.
- 注释必须使用中文。所有导出函数、组合式函数、store action、API 封装、工具函数，以及非平凡的本地辅助函数，都必须包含必要注释，说明用途以及不明显的参数、返回值、副作用、业务约束或失败行为；不要给简单回调或命名和类型已经足够清晰的代码添加重复注释，遇到只能复述代码的注释时优先改进命名和类型。
- Do not add unit tests by default. Run existing validation commands after code changes when relevant.
- Do not create commits unless explicitly asked.
- 永远不准使用edge浏览器做任何测试，默认用codex内置浏览器或者谷歌浏览器
- 每次用 Swagger SKill拿swagger.json就先把json复制到项目本地使用，不要一直去拿，任务做完就删掉这个临时文件。
- 新增的函数都要有必要的中文注释，这一点极其重要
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
- Use current 6.X utilities and hooks such as `useLoading`, `useFormDialog`, `useSearchReset`, `useSearchToggle`, `useDateRangeQuery`, `useTableSelection`, `useTreeTableExpand`, `right-toolbar`, `pagination`, `dict-tag`, `image-upload`, `file-upload`, and `editor`.
- Use `AxiosPromise` from `@/utils/api-types` and `PageResult` from `@/api/types`.
- Keep permission strings in the RuoYi format: `[module]:[business]:[action]`.
- Do not hardcode dictionary labels when a system dict exists.
- Keep frontend API adapters aligned with the confirmed backend API contract. Existing RuoYi route prefixes are useful framework references, not mandatory business constraints for company-specific features.
- Keep endpoint details in API adapter files instead of scattering URLs across pages.

## Future Planning

- OAuth2, DingTalk, company domain account binding, external-user binding, and API-permission mapping are future business features. Do not implement schemas or hard-code assumptions until the backend contract is confirmed.
- Current authentication is the username/password/captcha flow in `src/api/login.ts`, `src/views/login.vue`, and `src/store/modules/user.ts`. Future OAuth2, DingTalk, and domain binding work must use the confirmed company/backend contract; old Plus social/client modules are not API references for this project.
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

Use one of these templates when asking AI to work in this repo. Most page work should use the Swagger/OpenAPI template when a contract URL or JSON exists; you do not need to manually list every field unless Swagger is incomplete.
More complete examples live in `.codex/skills/frontend-crud-coding/references/examples.md`.

### Swagger/OpenAPI Driven Page

```text
使用 $swagger-skill 和 $frontend-crud-coding 根据 Swagger/OpenAPI 实现前端页面。
Swagger/OpenAPI: [swagger.json URL or local JSON path]
模块: [module]
业务: [business]
页面路径: src/views/[module]/[business]/index.vue
API 路径: src/api/[module]/[business]/index.ts
类型路径: src/api/[module]/[business]/types.ts
目标功能: [列表/搜索/新增/修改/删除/详情/导出/导入/上传/状态切换]
权限前缀: [module]:[business]
参考页面: [existing view path]
不应改变: [behavior, UI, route, permission, or data contract to preserve]
验证命令: [command]
```

### New Standard CRUD Page

```text
使用 $frontend-crud-coding 新增标准前端 CRUD 页面。
模块: [module]
业务: [business]
页面路径: src/views/[module]/[business]/index.vue
API 路径: src/api/[module]/[business]/index.ts
类型路径: src/api/[module]/[business]/types.ts
接口契约: [Swagger/OpenAPI URL, local JSON path, or confirmed endpoint list]
权限前缀: [module]:[business]
字段: [only list fields not clear from the interface contract]
需要功能: [分页/新增/修改/删除/详情/导出/导入/字典/日期范围/树表/上传]
参考页面: [existing view path]
参考 API: [existing api path]
验证命令: [command]
```

### Modify Existing Page

```text
使用 $frontend-crud-coding 修改已有前端页面。
目标页面: [view path]
目标 API/types: [api path or types path]
变更目标: [what should change]
不应改变: [behavior, UI, route, permission, or data contract to preserve]
参考现有写法: [nearby module path]
涉及接口: [method + URL + request/response shape]
验证命令: [command]
```

### Sync Backend Endpoint To Frontend

```text
使用 $swagger-skill 和 $frontend-crud-coding 根据后端接口补前端调用。
Swagger/OpenAPI: [swagger.json URL or local JSON path, if available]
后端接口: [method + URL, or operation summary/tag]
请求参数: [params/body, only if Swagger is incomplete]
响应数据: [response shape, only if Swagger is incomplete]
前端 API 函数名: [functionName]
前端类型名: [VO/Form/Query or custom type names]
调用页面: [view path]
权限标识: [module:business:action]
是否需要下载: [yes/no]
参考接口: [existing api function path]
验证命令: [command]
```

### Route, Permission, Dict, Or Cache Issue

```text
使用 $frontend-crud-coding 排查前端框架行为。
问题类型: [route/permission/dict/tab-cache/request/error-handling]
现象: [actual behavior]
期望: [expected behavior]
相关页面: [view path]
相关菜单或路由配置: [menu route name/path/meta]
相关权限或字典: [permission string or dict type]
最近改动: [what changed recently]
```

### OAuth2, DingTalk, Domain Account Binding

```text
使用 $frontend-crud-coding 规划或实现认证绑定前端功能。
功能类型: [OAuth2/DingTalk/domain-account/user-binding/provider-config]
目标页面: [view path]
后端接口: [method + URL + request/response shape]
绑定关系: [local user field + external identity field]
权限标识: [module:business:action]
参考页面: [existing login/user/profile/menu/role page]
验证命令: [command]
```

### API Permission Mapping Page

```text
使用 $frontend-crud-coding 规划或实现接口权限映射页面。
目标页面: [view path]
映射对象: [apiCode/method/path/menuId/permissionId/perms/status]
后端接口: [method + URL + request/response shape]
绑定规则: [API 与菜单/按钮/权限 ID 的关系]
是否支持刷新缓存: [yes/no]
参考页面: [existing system/menu/system/role/system/user page]
验证命令: [command]
```

### Component Or Utility Refactor

```text
使用 $frontend-crud-coding 修改组件或工具函数。
目标文件: [component or utility path]
使用场景: [where it is used]
输入类型: [props, params, emitted events]
输出类型: [return value, emitted events, rendered behavior]
兼容要求: [existing callers to preserve]
参考实现: [nearby component or utility path]
验证命令: [command]
```
