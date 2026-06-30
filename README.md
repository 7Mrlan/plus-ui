# YZL SSO Client

SSO统一认证前端客户端，面向 YZL 内部统一认证、系统管理、权限管理和运维监控场景。

## 技术栈

- Vue 3
- TypeScript
- Element Plus
- Vite
- Pinia
- Vue Router

## 前端运行

```bash
# 安装依赖
pnpm install --registry=https://registry.npmmirror.com

# 启动服务
pnpm dev

# 构建开发环境
pnpm build:dev

# 构建生产环境
pnpm build:prod
```

默认前端访问地址为 `http://localhost:80`。本地一键启动脚本会将开发端口覆盖为 `http://localhost:5173`。

## 项目定位

- 统一认证入口
- 系统用户、角色、菜单、部门与岗位管理
- 字典、参数、通知公告维护
- 操作日志、登录日志、在线用户与任务监控
- 代码生成与系统工具入口

## API 契约

内部 JSON API 统一使用 `{ code, msg, data }` 标准响应结构。前端请求层会拒绝非标准响应，分页、登录、用户信息、OAuth 和上传接口都必须把业务字段放入 `data`。详见 `docs/api-result-contract.md`。

## 多语言迁移

新增或修改用户可见文本必须使用稳定 i18n key，并同步提供中文和英文文案。迁移规则、审计命令和后端 key 契约见 `docs/i18n-migration.md`。
