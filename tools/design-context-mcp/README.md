# Design Context MCP

只读 MCP Server，用于让 Codex 读取本地 `design/**/design.json`，不依赖即时设计插件或设计稿编辑权限。

## Codex 配置示例

把路径替换成你的仓库绝对路径：

```toml
[mcp_servers.design-context]
command = "node"
args = ["D:/code/plus-ui/tools/design-context-mcp/server.mjs", "--root", "D:/code/plus-ui/design"]
```

## Tools

- `list_designs`
- `get_design_tokens`
- `get_component_tree`
- `get_node_detail`
