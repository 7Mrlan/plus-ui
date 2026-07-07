# YZL SSO Client

YZL SSO Client 是面向公司内部统一认证、系统管理、权限管理和工作台入口的前端客户端。本项目基于 RuoYi-Vue-Plus 6.X 前端体系改造，聚焦 SSO/OAuth、DingTalk 登录绑定、后台权限管理、运维监控和 HYN 组件体系。

## 项目定位

- 统一认证入口：账号密码、验证码、DingTalk 扫码、OAuth 授权和绑定流程。
- 系统管理后台：用户、角色、菜单、部门、岗位、字典、参数、通知公告等管理页面。
- 运维监控工具：在线用户、操作日志、登录日志、服务监控、缓存监控等页面。
- 工作台与应用中心：公司内部应用入口、指标卡片和应用分类展示。
- HYN 组件体系：封装表格、弹窗、表单、虚拟表格、虚拟树表、实体选择等高复用组件。

## 技术栈

| 类型 | 技术 |
| --- | --- |
| 框架 | Vue 3、Vite |
| 语言 | TypeScript |
| UI | Element Plus、HYN Components |
| 状态与路由 | Pinia、Vue Router |
| 请求 | axios、标准 `ApiResult<T>` 响应契约 |
| 工程化 | pnpm、oxlint、oxfmt、vue-tsc |
| 多语言 | vue-i18n、`src/lang/modules/*` |

## 快速开始

### 环境要求

- Node.js `>=22.13.0`
- pnpm `>=10.0.0`

项目通过 `packageManager` 固定 pnpm 版本。若本机 pnpm 版本不一致，优先使用 Corepack：

```bash
corepack enable
corepack pnpm@10.0.0 install --registry=https://registry.npmmirror.com
```

### 安装依赖

```bash
pnpm install --registry=https://registry.npmmirror.com
```

### 启动前端

```bash
pnpm dev
```

默认开发端口来自 `.env.development` 的 `VITE_APP_PORT=80`，访问地址为 `http://localhost:80`。如果使用本地一键启动脚本，脚本会把前端开发服务端口覆盖为 `5173`，访问地址为 `http://localhost:5173`。

```powershell
powershell -ExecutionPolicy Bypass -File D:\code\start-ruoyi-dev.ps1
```

停止本地全栈服务：

```powershell
powershell -ExecutionPolicy Bypass -File D:\code\stop-ruoyi-dev.ps1
```

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 启动开发服务器 |
| `pnpm build:dev` | 构建开发环境产物 |
| `pnpm build:prod` | 构建生产环境产物 |
| `pnpm lint` | 运行 oxlint 和 HYN 表单守卫检查 |
| `pnpm lint:fix` | 自动修复 oxlint 可修复问题 |
| `pnpm fmt` | 使用 oxfmt 格式化项目 |
| `pnpm i18n:audit` | 审计用户可见文本和语言包结构 |
| `pnpm comment:audit` | 审计项目注释规范 |
| `pnpm upstream:scan` | 扫描上游 future/6.X 差异 |

## 环境变量

主要环境配置在 `.env.development` 和 `.env.production` 中维护。

| 变量 | 说明 |
| --- | --- |
| `VITE_APP_TITLE` | 浏览器标题和应用标题 |
| `VITE_APP_BASE_API` | 前端请求代理前缀，开发环境默认 `/dev-api` |
| `VITE_APP_BASE_URL` | 开发环境后端目标地址，由 Vite proxy 转发 |
| `VITE_APP_STATIC_PREFIX` | 静态资源代理前缀 |
| `VITE_APP_HOST` | 开发服务器监听地址 |
| `VITE_APP_PORT` | 开发服务器端口，默认 `80` |
| `VITE_APP_CONTEXT_PATH` | 部署上下文路径，默认 `/` |
| `VITE_ENABLE_HYN_COMPONENT_DOCS` | 是否启用本地 HYN 组件文档路由 |
| `VITE_BUILD_COMPRESS` | 生产构建压缩方式 |

不要在前端环境文件中提交个人密钥、临时 token 或未确认的后端地址。

## 项目结构

```text
src/
├── api/                 # API 封装和接口类型
├── assets/              # 静态样式、图片和图标资源
├── components/          # 通用组件，HYN 公共组件位于 components/Hyn
├── directive/           # Vue 指令
├── enums/               # 枚举定义
├── hooks/               # 组合式函数
├── lang/                # vue-i18n 语言包
├── layout/              # 后台布局
├── plugins/             # 全局插件和工具注入
├── router/              # 路由定义和动态路由处理
├── store/               # Pinia store
├── types/               # 全局类型声明
├── utils/               # 请求、权限、缓存、下载等工具
└── views/               # 页面模块

docs/                    # 项目契约、迁移说明和维护文档
gen/                     # 代码生成模板
tools/                   # 审计、同步、设计稿转换等脚本
vite/                    # Vite 插件配置
```

## 开发约定

### API 契约

内部 JSON API 统一使用标准响应结构：

```ts
type ApiResult<T> = {
  code: number;
  msg: string;
  data: T;
};
```

- API 封装使用 `AxiosPromise<T>`，它等价于 `Promise<ApiResult<T>>`。
- 分页接口返回 `ApiResult<PageResult<T>>`，页面读取 `response.data.rows` 和 `response.data.total`。
- 不接受顶层 `rows/total`、裸数组、裸对象、`message`、`ret`、`code=2000` 等非标准响应。
- 详细约束见 `docs/api-result-contract.md`。

### 多语言

- 新增或修改用户可见文本必须使用稳定 i18n key。
- 同步补齐 `src/lang/modules/zh_CN` 和 `src/lang/modules/en_US` 的同结构文案。
- 业务数据、用户输入、后端字段值、菜单、字典和后端错误默认按后端原值展示，只有后端提供确认的 key 或 localized 字段时才翻译。
- 修改 UI 文案、路由标题、公共组件、生成模板或语言包后运行 `pnpm i18n:audit`。
- 详细规则见 `docs/i18n-migration.md` 和 `docs/i18n-ai-coding-guide.md`。

### HYN 组件边界

- 公共 HYN 组件入口固定为 `src/components/Hyn/HynXxx/index.vue`。
- 页面和生成模板直接使用 HYN 组件标签，不写页面级默认组件 import。
- HYN 类型从 `@/components/Hyn/types` 导入。
- adapter 从 `@/components/Hyn/adapters/*` 导入，composable 从 `@/components/Hyn/composables/*` 导入。
- `internal/`、`renderers/` 和私有子组件不是公共 API，不得被页面或生成模板直接 import。
- 详细说明见 `HYN_COMPONENT_SYSTEM.md`。

## 开发流程

1. 开始前阅读 `AGENTS.md` 和相关模块的现有代码。
2. 根据后端 Swagger/OpenAPI 或明确的请求/响应样例实现 API、类型和页面。
3. 页面代码优先匹配附近模块写法，避免引入新的无关抽象。
4. 修改后运行最小相关验证命令，例如 `pnpm i18n:audit`、`pnpm lint`、`pnpm build:dev`。
5. 保持变更未提交，除非明确需要创建 Git commit。

## AI 协作入口

- 项目级 AI 规则：`AGENTS.md`
- 前端 CRUD 参考：`.codex/skills/frontend-crud-coding/references/frontend.md`
- 代码生成示例：`.codex/skills/frontend-crud-coding/references/examples.md`
- 注释规则：`.codex/skills/frontend-crud-coding/references/commenting.md`
- HYN 组件规则：`.codex/skills/frontend-crud-coding/references/hyn-components.md`
- 官方 6.X 文档镜像入口：`.codex/skills/frontend-crud-coding/references/official-plus-ui-docs.md`

## 许可证

本项目使用 [MIT License](LICENSE)。
