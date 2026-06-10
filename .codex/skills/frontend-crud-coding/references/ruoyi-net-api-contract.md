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
- User profile `GET /system/user/profile` follows the local RuoYi.Net page contract: `response.data` is the user object, while `roleGroup` and `postGroup` are top-level fields. Do not require `response.data.user` for the profile page.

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

Current RuoYi.Net first-scope differences:

- Department has no `deptCategory`; `leader` is a text field. Do not call `/system/user/list/dept/{deptId}` for a department leader picker.
- User has no `/system/user/optionselect`, `/system/user/unlock`, or `/system/user/list/dept/{deptId}`. User detail/profile responses may expose `user`, `roles`, `posts`, `roleIds`, `postIds`, `roleGroup`, and `postGroup` at the top level.
- RuoYi.Net list endpoints may return `rows` and `total` at the top level. The Plus UI request adapter normalizes that shape to `data.rows` and `data.total`, so current pages and `gen/*.vm` templates can keep the `res.data?.rows` / `res.data?.total` pattern.
- User password APIs use normal request parameters/body from RuoYi.Net. Do not add Plus UI `isEncrypt` requirements for this backend mode.
- User avatar upload is `POST /system/user/profile/avatar` with form field `avatarfile`; the response image URL is `imgUrl`.
- Post has only `/system/post/list`, `/system/post/{id}`, `POST /system/post`, `PUT /system/post`, and `DELETE /system/post/{id}`. Do not call `/system/post/optionselect` or post department tree APIs.
- Role data scope uses `PUT /system/role/dataScope`; do not call `/system/role/permission`.
- Menu deletion uses `DELETE /system/menu/{id}`; do not call `/system/menu/cascade/{ids}`.
- Login log uses `/monitor/logininfor/*`. Keep API adapters under `src/api/monitor/logininfor`; the view can stay at `src/views/monitor/logininfo/index.vue` through the route alias above.
- Plus-only modules such as OSS, workflow, AI, client management, message push, and social binding are not RuoYi.Net first-scope contracts.

## Monitor And Tool API Scope

- Online user first scope uses `GET /monitor/online/list` and `DELETE /monitor/online/{tokenId}`. Do not call Plus-only `/monitor/online` or `/monitor/online/myself`.
- Cache monitor supports:
  - `GET /monitor/cache`
  - `GET /monitor/cache/getNames`
  - `GET /monitor/cache/getKeys/{cacheName}`
  - `GET /monitor/cache/getValue/{cacheName}/{cacheKey}`
  - `DELETE /monitor/cache/clearCacheName/{cacheName}`
  - `DELETE /monitor/cache/clearCacheKey/{cacheKey}`
  - `DELETE /monitor/cache/clearCacheAll`
- Job monitor uses `/monitor/job/*`; job log uses `/monitor/jobLog/*`. Keep both API/type modules separate even if the page shows logs in a dialog.
- Server monitor uses `GET /monitor/server` and should render the RuoYi.Net server payload shape, not the Plus backend shape.
- Druid and form build pages are not guaranteed backend capabilities in RuoYi.Net first scope. Prefer accessible Vue 3 placeholders unless the backend exposes a confirmed endpoint.
- Swagger can point an iframe to `${VITE_APP_BASE_URL}/swagger-ui/index.html`; avoid hardcoded production domains.

## Code Generator Contract

RuoYi.Net generator contract comes from `D:\code\RuoYi.Net\ruoyi-ui\src\api\tool\gen.js`.
Use Plus UI Vue 3 templates in this repository for page generation; use the RuoYi.Net Vue 2 generator pages only to confirm endpoint names and payloads.

- Table list: `GET /tool/gen/list`
- Importable DB table list: `GET /tool/gen/db/list`
- Table detail: `GET /tool/gen/{tableId}`
- Update table config: `PUT /tool/gen`
- Import tables: `POST /tool/gen/importTable` with `{ tables }`
- Preview table: `GET /tool/gen/preview/{tableId}`
- Delete table: `DELETE /tool/gen/{tableId}`
- Generate one table: `GET /tool/gen/genCode/{tableName}`
- Sync one table: `GET /tool/gen/synchDb/{tableName}`
- Batch download: `/tool/gen/batchGenCode?tables=...`

Do not use Plus-only generator fields or endpoints such as `getDataNames`, `dataName`, or `tableIdStr` for RuoYi.Net adaptation.

## AI Coding Rule

For RuoYi.Net backend adaptation tasks:

1. Read `frontend.md` for Plus UI coding style.
2. Read this file for backend contract differences.
3. Read the matching local RuoYi.Net `ruoyi-ui/src/api/**` file as the concrete API source.
4. Change Plus UI API adapters/pages minimally.
5. Do not copy RuoYi.Net Vue 2 pages into Plus UI Vue 3 pages.
