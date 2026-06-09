# RuoYi.Net Backend API Contract

This reference records the frontend-facing contract for adapting this Plus UI 6.X workspace to the local RuoYi.Net backend.
It is a contract reference for AI coding, not a copy target. Keep Plus UI as the frontend base.

## Sources

- Local backend reference: `D:\code\RuoYi.Net`
- RuoYi.Net frontend contract:
  - `ruoyi-ui/src/api/login.js`
  - `ruoyi-ui/src/api/menu.js`
  - `ruoyi-ui/src/store/modules/user.js`
  - `ruoyi-ui/src/store/modules/permission.js`
- RuoYi.Net menu and captcha defaults:
  - `sql/ry_net_mysql.sql`
  - `sql/ry_net_sqlserver.sql`

Do not modify the backend repository from this frontend workspace task.

## Current Frontend Mode

- Frontend base: Plus UI 6.X.
- Backend target in development: `VITE_APP_BASE_URL = 'http://10.6.94.34:5000'`.
- Frontend requests must still use `VITE_APP_BASE_API = '/dev-api'`; Vite proxy forwards to the backend target.
- RuoYi.Net expects normal JSON requests. Keep `VITE_APP_ENCRYPT = false`.
- RuoYi.Net does not provide Plus UI message push/SSE endpoints in the first scope. Keep `VITE_APP_MESSAGE_ENABLED = false` unless the backend adds that contract.
- `clientid` is a Plus backend convention. Do not make it required for RuoYi.Net login or API design.

## Auth And Session

| Capability | Method | URL | Request | Response |
| --- | --- | --- | --- | --- |
| Captcha | `GET` | `/captchaImage` | none | `{ code, msg, captchaEnabled?, uuid?, img? }` |
| Login | `POST` | `/login` | `{ username, password, code?, uuid? }` | `{ code, msg, token }` |
| User info | `GET` | `/getInfo` | token header | `{ code, msg, user, roles, permissions }` |
| Routers | `GET` | `/getRouters` | token header | `{ code, msg, data: Route[] }` |
| Logout | `POST` | `/logout` | token header | `{ code, msg }` |
| Register | `POST` | `/register` | register form | `{ code, msg }` |

Implementation notes:

- Login token is `res.token` after the request interceptor resolves the backend JSON. Do not expect Plus `res.data.access_token`.
- `getInfo` returns `user`, `roles`, and `permissions` at the top level. Do not require Plus `res.data.user`.
- Captcha display is controlled by `captchaEnabled`.
  - `true` or missing: show captcha and submit `code` and `uuid`.
  - `false`: hide captcha and submit username/password only.
- RuoYi.Net relative avatars should be prefixed with `VITE_APP_BASE_API`; full URLs and data/blob URLs should be used as-is.

## Dynamic Menu Compatibility

RuoYi.Net router data is compatible with the standard RuoYi dynamic router shape:

- `Layout`
- `ParentView`
- `InnerLink`
- component paths relative to `src/views`, for example `system/user/index`

Known first-scope mapping:

| RuoYi.Net component | Plus UI component |
| --- | --- |
| `monitor/logininfor/index` | `monitor/logininfo/index` |
| `monitor/logininfor` | `monitor/logininfo/index` |

If a RuoYi.Net menu component does not exist in Plus UI yet, route it to `views/error/404.vue` instead of returning `undefined`.
This avoids a white screen while keeping the missing module visible for later adaptation.

## Basic System API Scope

The first adaptation scope should prioritize:

- `/system/user/*`
- `/system/menu/*`
- `/system/dept/*`
- `/system/post/*`
- `/system/dict/*`
- `/system/config/*`
- `/system/notice/*`
- `/system/role/*`

Many basic system CRUD prefixes are close to Plus UI, but always verify the local RuoYi.Net `ruoyi-ui/src/api/**` file before changing a page or adapter.

Known mismatches to verify before implementation:

- Login log uses `/monitor/logininfor/*`, while Plus UI currently has `/monitor/loginInfo/*`.
- Role data scope uses `/system/role/dataScope`, while Plus UI has related role permission APIs.
- RuoYi.Net menu may include monitor/tool pages that Plus UI 6.X does not currently implement.
- Plus-only modules such as OSS, workflow, AI, client management, message push, and social binding are not RuoYi.Net first-scope contracts.

## AI Coding Rule

For RuoYi.Net backend adaptation tasks:

1. Read `frontend.md` for Plus UI coding style.
2. Read this file for backend contract differences.
3. Read the matching local RuoYi.Net `ruoyi-ui/src/api/**` file as the concrete API source.
4. Change Plus UI API adapters/pages minimally.
5. Do not copy RuoYi.Net Vue 2 pages into Plus UI Vue 3 pages.
