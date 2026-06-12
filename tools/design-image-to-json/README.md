# Design Image To JSON

把即时设计开发者模式导出的 `svg/pdf/png/jpg` 转成 Codex 可读取的 `design.json`。

## 用法

```powershell
node tools/design-image-to-json/index.mjs --input .\src\assets\images\应用中心.png --name application-center
```

默认输出：

- `design/application-center/source.*`
- `design/application-center/design.json`
- `design/application-center/overlay.html`

`design.json` 和 `overlay.html` 都引用同目录下复制出的 `source.*`，方便设计目录脱离 `src/assets` 独立读取。

## 输入建议

优先导出 `SVG`，其次 `PDF`，最后使用 `2x/3x PNG`。`SVG` 会走本地解析；`PNG/JPG` 需要 OpenAI 兼容接口，并调用 Responses API 生成结构化 JSON。官方 OpenAI 和中转站都可以用，只要中转站兼容 `/v1/responses`。

```powershell
$env:DESIGN_OPENAI_API_KEY="sk-..."
$env:DESIGN_OPENAI_BASE_URL="https://你的中转站域名/v1"
$env:OPENAI_DESIGN_MODEL="gpt-4.1"
node tools/design-image-to-json/index.mjs --input .\design-src\application-center.png --name application-center
```

脚本会自动读取项目根目录下的 `.env`、`.env.local`、`.env.development`、`.env.development.local`。也兼容这些常见环境变量：

- Key: `DESIGN_OPENAI_API_KEY`、`OPENAI_API_KEY`、`OPENAI_PROXY_API_KEY`
- Base URL: `DESIGN_OPENAI_BASE_URL`、`OPENAI_BASE_URL`、`OPENAI_API_BASE`、`OPENAI_API_HOST`、`OPENAI_PROXY_BASE_URL`
- Model: `OPENAI_DESIGN_MODEL`、`DESIGN_OPENAI_MODEL`、`OPENAI_MODEL`

OpenAI 官方图片接口常用 `high/auto/low` 细节等级，本工具默认 `high`。如果你的网关支持 `original`，可显式设置：

```powershell
$env:OPENAI_IMAGE_DETAIL="original"
```

## Codex 自动执行

后续你可以直接说：

```text
用这张设计图生成 design json，然后按它实现页面
```

如果仓库里能找到唯一候选图片，Codex 会直接运行提取命令；如果有多个候选图片，Codex 会选最相关的文件或先向你确认。只有在 `PNG/JPG` 且没有可用 API Key 时，才需要你补充中转站环境变量。

## 校准

打开 `overlay.html`，检查识别框和源图的偏差。低置信度节点会用红色显示；这些节点在实现页面时只作为参考，不应机械照搬。
