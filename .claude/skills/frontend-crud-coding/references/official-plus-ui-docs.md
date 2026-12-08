# Official Plus UI 6.X Docs Mirror

This file is the local entry point for the official 6.X frontend documentation mirror.
Use it only when the task needs official framework documentation beyond the concise project rules in `frontend.md`.

Source site:

- `https://plus-doc.dromara.org/#/6.X/plus-ui/home`
- Raw markdown base: `https://plus-doc.dromara.org/6.X/plus-ui/`

Local mirror:

- `references/plus-ui-docs/6.X/`

## Read Order

1. Read `frontend.md` first for this repository's AI coding rules.
2. Read this index only when official 6.X docs are needed.
3. Load only the specific mirrored doc that matches the task.
4. If official docs conflict with real source code in the current branch, use the current branch source code.

## Mirrored Docs

| Topic | Local file |
| --- | --- |
| Project intro and 6.X branch notes | `plus-ui-docs/6.X/home.md` |
| Sidebar and doc navigation | `plus-ui-docs/6.X/_sidebar.md` |
| Common methods | `plus-ui-docs/6.X/common_func.md` |
| Development norms | `plus-ui-docs/6.X/dev_norm.md` |
| Request flow | `plus-ui-docs/6.X/request_process.md` |
| Common hooks | `plus-ui-docs/6.X/hooks_use.md` |
| CRUD/list page writing | `plus-ui-docs/6.X/crud_page.md` |
| Router usage | `plus-ui-docs/6.X/router_use.md` |
| Component usage | `plus-ui-docs/6.X/component_use.md` |
| Component documentation | `plus-ui-docs/6.X/component_doc.md` |
| Permission usage | `plus-ui-docs/6.X/permissions_use.md` |
| Page cache | `plus-ui-docs/6.X/page_cache.md` |
| Icon usage | `plus-ui-docs/6.X/icon_use.md` |
| Dictionary usage | `plus-ui-docs/6.X/dict_use.md` |
| Parameter usage | `plus-ui-docs/6.X/param_use.md` |
| Exception handling | `plus-ui-docs/6.X/exception_handling.md` |
| Content copy | `plus-ui-docs/6.X/content_copy.md` |

## Useful Search Patterns

Use these when the mirrored docs are large:

```bash
rg "useLoading|useFormDialog|useTableSelection|useDateRangeQuery" .claude/skills/frontend-crud-coding/references/plus-ui-docs/6.X
rg "v-hasPermi|checkPermi|permission" .claude/skills/frontend-crud-coding/references/plus-ui-docs/6.X
rg "right-toolbar|dict-tag|pagination|el-table" .claude/skills/frontend-crud-coding/references/plus-ui-docs/6.X
rg "request|download|AxiosPromise|PageResult" .claude/skills/frontend-crud-coding/references/plus-ui-docs/6.X
```
