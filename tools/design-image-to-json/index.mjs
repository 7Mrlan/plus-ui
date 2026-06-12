#!/usr/bin/env node
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_VERSION = '1.0.0';
const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_OPENAI_MODEL = 'gpt-4.1';
const DEFAULT_IMAGE_DETAIL = 'high';
const RASTER_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg']);
const VECTOR_EXTENSIONS = new Set(['.svg']);
const PDF_EXTENSIONS = new Set(['.pdf']);

/**
 * @typedef {{ x: number; y: number; width: number; height: number }} BBox
 * @typedef {{ top: number | null; right: number | null; bottom: number | null; left: number | null }} Padding
 * @typedef {{ display: string | null; direction: string | null; gap: number | null; padding: Padding; align: string | null; justify: string | null }} DesignLayout
 * @typedef {{ fontFamily: string | null; fontSize: number | null; fontWeight: string | null; lineHeight: number | null; color: string | null; background: string | null; border: string | null; radius: number | null; shadow: string | null; opacity: number | null }} DesignStyle
 * @typedef {{ id: string; parentId: string | null; name: string; role: string; bboxPx: BBox; text: string | null; style: DesignStyle; layout: DesignLayout; children: string[]; componentHint: string | null; confidence: number }} DesignNode
 * @typedef {{ schemaVersion: string; sourceFile: { path: string; type: string; mimeType: string; width: number; height: number }; canvas: { width: number; height: number; scale: number; background: string }; tokens: { colors: Array<{ value: string; usage: string; confidence: number }>; fonts: Array<{ family: string; usage: string; confidence: number }>; fontSizes: Array<{ value: number; usage: string; confidence: number }>; spacing: Array<{ value: number; usage: string; confidence: number }>; radii: Array<{ value: number; usage: string; confidence: number }>; shadows: Array<{ value: string; usage: string; confidence: number }> }; nodes: DesignNode[]; tables: Array<{ id: string; name: string; bboxPx: BBox; columns: Array<{ name: string; x: number; width: number; componentHint: string | null }>; rows: Array<{ y: number; height: number; cells: string[] }>; confidence: number }>; confidence: { overall: number; extractionMethod: string; notes: string[] } }} DesignDocument
 * @typedef {{ tag: string; attrs: Record<string, string>; children: XmlNode[]; text: string }} XmlNode
 */

const EMPTY_PADDING = Object.freeze({ top: null, right: null, bottom: null, left: null });

/**
 * 主流程负责选择解析器、写出规范 JSON，并生成便于人工校准的覆盖层页面。
 */
async function main() {
  const cli = parseCliArgs(process.argv.slice(2));
  if (cli.values.help) {
    printUsage();
    return;
  }

  await loadProjectEnvFiles();

  const inputPath = resolveInputPath(cli.values.input);
  const extension = path.extname(inputPath).toLowerCase();
  const name = resolveDesignName(cli.values.name, inputPath);
  const outputDir = resolveOutputDir(cli.values.out, name);
  const sourceInfo = await readSourceInfo(inputPath, extension);
  const sourceFileName = `source${extension}`;
  const copiedSourcePath = path.join(outputDir, sourceFileName);

  await mkdir(outputDir, { recursive: true });
  await copyFile(inputPath, copiedSourcePath);

  const schema = await readJsonFile(path.join(SCRIPT_DIR, 'design-schema.json'));
  const design = await extractDesignDocument(inputPath, extension, sourceInfo, schema, cli.values);
  const normalizedDesign = normalizeDesignDocument(design, copiedSourcePath, sourceInfo, extension);

  validateDesignDocument(normalizedDesign);

  const designJsonPath = path.join(outputDir, 'design.json');
  const overlayPath = path.join(outputDir, 'overlay.html');

  await writeFile(designJsonPath, `${JSON.stringify(normalizedDesign, null, 2)}\n`, 'utf8');
  await writeFile(overlayPath, createOverlayHtml(normalizedDesign, sourceFileName), 'utf8');

  console.log(
    JSON.stringify(
      {
        ok: true,
        designJson: designJsonPath,
        overlay: overlayPath,
        source: copiedSourcePath,
        extractionMethod: normalizedDesign.confidence.extractionMethod
      },
      null,
      2
    )
  );
}

/**
 * 解析命令行参数，保持 CLI 行为显式，避免在脚本内部隐藏输入来源。
 *
 * @param {string[]} argv
 * @returns {ReturnType<typeof parseArgs>}
 */
function parseCliArgs(argv) {
  return parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      input: { type: 'string', short: 'i' },
      name: { type: 'string', short: 'n' },
      out: { type: 'string', short: 'o' },
      model: { type: 'string' },
      'openai-api-key': { type: 'string' },
      'openai-base-url': { type: 'string' },
      'image-detail': { type: 'string' },
      'no-openai': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' }
    }
  });
}

/**
 * 加载项目内常见 .env 文件，让设计解析脚本能直接复用用户在前端项目中配置的中转站变量。
 */
async function loadProjectEnvFiles() {
  const envFiles = ['.env', '.env.local', '.env.development', '.env.development.local'];
  for (const envFile of envFiles) {
    const envPath = path.resolve(envFile);
    if (!existsSync(envPath)) {
      continue;
    }
    const content = await readFile(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const parsed = parseEnvLine(line);
      if (!parsed || process.env[parsed.key] !== undefined) {
        continue;
      }
      process.env[parsed.key] = parsed.value;
    }
  }
}

/**
 * 解析单行 .env 配置，支持引号包裹的值，并忽略注释和空行。
 *
 * @param {string} line
 * @returns {{ key: string; value: string } | null}
 */
function parseEnvLine(line) {
  const trimmedLine = line.trim();
  if (!trimmedLine || trimmedLine.startsWith('#')) {
    return null;
  }
  const equalIndex = trimmedLine.indexOf('=');
  if (equalIndex <= 0) {
    return null;
  }
  const key = trimmedLine.slice(0, equalIndex).trim();
  let value = trimmedLine.slice(equalIndex + 1).trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  }
  return { key, value };
}

/**
 * 输出最短可执行说明，方便设计同学导出图片后直接交给 Codex 运行。
 */
function printUsage() {
  console.log(`Usage:
  node tools/design-image-to-json/index.mjs --input <design.svg|design.pdf|design.png|design.jpg> --name <design-name>

Options:
  --input, -i           设计导出文件路径，支持 svg/pdf/png/jpg/jpeg
  --name, -n            输出目录名称，默认取文件名 slug
  --out, -o             输出目录，默认 design/<name>
  --model               OpenAI 视觉模型，默认 OPENAI_DESIGN_MODEL/OPENAI_MODEL/${DEFAULT_OPENAI_MODEL}
  --openai-api-key      OpenAI 或中转站 API Key；更推荐用环境变量，避免命令历史泄露
  --openai-base-url     OpenAI 兼容接口地址，默认 OPENAI_BASE_URL/OPENAI_API_BASE/${DEFAULT_OPENAI_BASE_URL}
  --image-detail        图片细节等级，默认 OPENAI_IMAGE_DETAIL/${DEFAULT_IMAGE_DETAIL}
  --no-openai           禁止调用 OpenAI；用于确认 raster 输入会明确失败
`);
}

/**
 * 校验输入路径存在，提前暴露路径错误。
 *
 * @param {string | boolean | undefined} input
 * @returns {string}
 */
function resolveInputPath(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    throw new Error('Missing required --input path.');
  }
  const resolved = path.resolve(input);
  if (!existsSync(resolved)) {
    throw new Error(`Input file does not exist: ${resolved}`);
  }
  return resolved;
}

/**
 * 根据文件名生成稳定输出目录名，避免中文或空格影响 CLI/MCP 路径读取。
 *
 * @param {string | boolean | undefined} name
 * @param {string} inputPath
 * @returns {string}
 */
function resolveDesignName(name, inputPath) {
  if (typeof name === 'string' && name.trim() !== '') {
    return slugify(name);
  }
  return slugify(path.basename(inputPath, path.extname(inputPath)));
}

/**
 * 解析输出目录，默认写入仓库根目录下的 design/<name>。
 *
 * @param {string | boolean | undefined} output
 * @param {string} name
 * @returns {string}
 */
function resolveOutputDir(output, name) {
  if (typeof output === 'string' && output.trim() !== '') {
    return path.resolve(output);
  }
  return path.resolve('design', name);
}

/**
 * 读取 JSON 文件并保留原始错误上下文，便于定位 schema 文件损坏。
 *
 * @param {string} filePath
 * @returns {Promise<Record<string, unknown>>}
 */
async function readJsonFile(filePath) {
  const content = await readFile(filePath, 'utf8');
  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`Invalid JSON file: ${filePath}. ${getErrorMessage(error)}`);
  }
}

/**
 * 根据文件类型提取画布尺寸和 MIME 类型。
 *
 * @param {string} inputPath
 * @param {string} extension
 * @returns {Promise<{ type: string; mimeType: string; width: number; height: number }>}
 */
async function readSourceInfo(inputPath, extension) {
  if (VECTOR_EXTENSIONS.has(extension)) {
    const svg = await readFile(inputPath, 'utf8');
    const dimensions = readSvgDimensions(svg);
    return { type: 'svg', mimeType: 'image/svg+xml', width: dimensions.width, height: dimensions.height };
  }
  if (PDF_EXTENSIONS.has(extension)) {
    const pdf = await readFile(inputPath);
    const dimensions = readPdfDimensions(pdf);
    return { type: 'pdf', mimeType: 'application/pdf', width: dimensions.width, height: dimensions.height };
  }
  if (RASTER_EXTENSIONS.has(extension)) {
    const image = await readFile(inputPath);
    const dimensions = readRasterDimensions(image, extension);
    return { type: extension.slice(1), mimeType: extension === '.png' ? 'image/png' : 'image/jpeg', width: dimensions.width, height: dimensions.height };
  }
  throw new Error(`Unsupported input extension: ${extension}. Supported: svg, pdf, png, jpg, jpeg.`);
}

/**
 * 按文件类型选择解析器；矢量文件本地解析，位图文件交给 OpenAI 视觉结构化输出。
 *
 * @param {string} inputPath
 * @param {string} extension
 * @param {{ type: string; mimeType: string; width: number; height: number }} sourceInfo
 * @param {Record<string, unknown>} schema
 * @param {Record<string, string | boolean | undefined>} values
 * @returns {Promise<DesignDocument>}
 */
async function extractDesignDocument(inputPath, extension, sourceInfo, schema, values) {
  if (VECTOR_EXTENSIONS.has(extension)) {
    const svg = await readFile(inputPath, 'utf8');
    return extractFromSvg(svg, sourceInfo);
  }
  if (PDF_EXTENSIONS.has(extension)) {
    const pdf = await readFile(inputPath);
    return extractFromPdf(pdf, sourceInfo);
  }
  if (RASTER_EXTENSIONS.has(extension)) {
    if (values['no-openai'] === true) {
      throw new Error('Raster input requires OpenAI vision extraction. Remove --no-openai or export SVG/PDF from JS.Design.');
    }
    const image = await readFile(inputPath);
    return extractFromRasterWithOpenAI(image, sourceInfo, schema, values);
  }
  throw new Error(`Unsupported input extension: ${extension}.`);
}

/**
 * 读取 SVG 画布尺寸，优先使用 width/height，缺失时回退到 viewBox。
 *
 * @param {string} svg
 * @returns {{ width: number; height: number }}
 */
function readSvgDimensions(svg) {
  const svgTag = svg.match(/<svg\b([^>]*)>/i);
  if (!svgTag) {
    throw new Error('Invalid SVG: missing <svg> root.');
  }
  const attrs = parseAttributes(svgTag[1]);
  const width = parseSvgLength(attrs.width);
  const height = parseSvgLength(attrs.height);
  if (width > 0 && height > 0) {
    return { width, height };
  }
  const viewBox = parseViewBox(attrs.viewBox);
  if (viewBox.width > 0 && viewBox.height > 0) {
    return { width: viewBox.width, height: viewBox.height };
  }
  throw new Error('Invalid SVG: width/height or viewBox is required.');
}

/**
 * 从 PDF MediaBox 中提取第一页尺寸；复杂 PDF 的图层坐标仍建议使用 PNG/OpenAI 路线。
 *
 * @param {Buffer} pdf
 * @returns {{ width: number; height: number }}
 */
function readPdfDimensions(pdf) {
  const content = pdf.toString('latin1');
  const mediaBox = content.match(/\/MediaBox\s*\[\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/);
  if (!mediaBox) {
    throw new Error('Unable to read PDF MediaBox. Export PNG/SVG from JS.Design for a more reliable parse.');
  }
  const left = Number(mediaBox[1]);
  const bottom = Number(mediaBox[2]);
  const right = Number(mediaBox[3]);
  const top = Number(mediaBox[4]);
  return { width: Math.abs(right - left), height: Math.abs(top - bottom) };
}

/**
 * 读取 PNG/JPEG 像素尺寸，确保视觉模型返回的坐标能映射到真实画布。
 *
 * @param {Buffer} image
 * @param {string} extension
 * @returns {{ width: number; height: number }}
 */
function readRasterDimensions(image, extension) {
  if (extension === '.png') {
    if (image.readUInt32BE(0) !== 0x89504e47) {
      throw new Error('Invalid PNG signature.');
    }
    return { width: image.readUInt32BE(16), height: image.readUInt32BE(20) };
  }
  return readJpegDimensions(image);
}

/**
 * 扫描 JPEG SOF 标记读取尺寸，避免引入图片处理依赖。
 *
 * @param {Buffer} image
 * @returns {{ width: number; height: number }}
 */
function readJpegDimensions(image) {
  if (image[0] !== 0xff || image[1] !== 0xd8) {
    throw new Error('Invalid JPEG signature.');
  }
  let offset = 2;
  while (offset < image.length) {
    if (image[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = image[offset + 1];
    const length = image.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: image.readUInt16BE(offset + 5), width: image.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  throw new Error('Unable to read JPEG dimensions.');
}

/**
 * 本地解析 SVG 节点、文本和基础样式，保留低置信度标记给人工 overlay 校准。
 *
 * @param {string} svg
 * @param {{ type: string; mimeType: string; width: number; height: number }} sourceInfo
 * @returns {DesignDocument}
 */
function extractFromSvg(svg, sourceInfo) {
  const root = parseXml(svg);
  const svgNode = root.children.find((node) => node.tag.toLowerCase() === 'svg');
  if (!svgNode) {
    throw new Error('Invalid SVG: missing root SVG node.');
  }

  /** @type {DesignNode[]} */
  const nodes = [];
  const rootId = 'svg-root';
  const rootDesignNode = createDesignNode(rootId, null, 'SVG Canvas', 'frame', { x: 0, y: 0, width: sourceInfo.width, height: sourceInfo.height }, null, emptyStyle(), 'svg', 0.95);
  nodes.push(rootDesignNode);
  walkSvgChildren(svgNode, rootId, nodes, { x: 0, y: 0, scaleX: 1, scaleY: 1 });
  backfillGroupBounds(nodes);

  return createDesignDocument(sourceInfo, '#ffffff', nodes, inferTables(nodes), collectTokens(nodes), 'svg-local', 0.82, [
    'SVG 使用本地解析，路径和复杂 transform 只保留基础几何信息。',
    '如文本被导出为 path，需要改用 PNG/OpenAI 视觉解析补全文案。'
  ]);
}

/**
 * PDF 本地解析只能获取画布和部分文本，适合作为兜底，不适合像素级还原。
 *
 * @param {Buffer} pdf
 * @param {{ type: string; mimeType: string; width: number; height: number }} sourceInfo
 * @returns {DesignDocument}
 */
function extractFromPdf(pdf, sourceInfo) {
  const content = pdf.toString('latin1');
  const texts = extractPdfText(content);
  const nodes = [
    createDesignNode('pdf-root', null, 'PDF Canvas', 'frame', { x: 0, y: 0, width: sourceInfo.width, height: sourceInfo.height }, null, emptyStyle(), 'pdf', 0.72)
  ];
  texts.forEach((text, index) => {
    const id = `pdf-text-${index + 1}`;
    nodes[0].children.push(id);
    nodes.push(createDesignNode(id, 'pdf-root', `Text ${index + 1}`, 'text', { x: 0, y: 0, width: 0, height: 0 }, text, { ...emptyStyle(), color: '#000000' }, 'pdf-text', 0.35));
  });

  return createDesignDocument(sourceInfo, '#ffffff', nodes, [], collectTokens(nodes), 'pdf-local-basic', 0.42, [
    'PDF 本地解析仅提取 MediaBox 和部分文本，不包含可靠图层坐标。',
    '需要高保真页面时，建议从即时设计导出 SVG 或 2x/3x PNG。'
  ]);
}

/**
 * 通过 OpenAI Responses API 将位图截图转成严格 schema 的结构化设计数据。
 *
 * @param {Buffer} image
 * @param {{ type: string; mimeType: string; width: number; height: number }} sourceInfo
 * @param {Record<string, unknown>} schema
 * @param {Record<string, string | boolean | undefined>} values
 * @returns {Promise<DesignDocument>}
 */
async function extractFromRasterWithOpenAI(image, sourceInfo, schema, values) {
  const openAiConfig = resolveOpenAiConfig(values);
  const imageUrl = `data:${sourceInfo.mimeType};base64,${image.toString('base64')}`;
  const requestBody = {
    model: openAiConfig.model,
    instructions: '你是资深前端设计稿解析器。只输出符合 JSON Schema 的结构化 UI 数据，不要解释。',
    input: [
      {
        role: 'user',
        content: [
          {
            type: 'input_text',
            text: [
              '从这张即时设计导出的页面/组件图片中提取可供 Codex 实现 Vue + Element Plus 页面使用的设计 JSON。',
              `原图尺寸为 ${sourceInfo.width}x${sourceInfo.height}px，所有 bboxPx 坐标必须相对原图左上角，以像素为单位。`,
              '重点识别标题、按钮、搜索框、筛选项、表格列、表格行、状态标签、操作按钮、颜色、字号、圆角、阴影和间距。',
              '无法确定的值仍要填写合理估计，并降低 confidence，不要省略 schema 要求字段。'
            ].join('\n')
          },
          {
            type: 'input_image',
            image_url: imageUrl,
            detail: openAiConfig.imageDetail
          }
        ]
      }
    ],
    text: {
      format: {
        type: 'json_schema',
        name: 'design_image_json',
        strict: true,
        schema: createOpenAiStructuredSchema(schema)
      }
    },
    max_output_tokens: 12000
  };

  const response = await postOpenAIResponse(`${openAiConfig.baseUrl.replace(/\/$/, '')}/responses`, openAiConfig.apiKey, requestBody);
  const outputText = extractResponseText(response);
  try {
    return JSON.parse(outputText);
  } catch (error) {
    throw new Error(`OpenAI returned invalid JSON. ${getErrorMessage(error)}. Raw output: ${outputText.slice(0, 1000)}`);
  }
}

/**
 * 将本地完整 JSON Schema 收敛为 OpenAI 严格结构化输出更稳定支持的子集。
 *
 * @param {Record<string, unknown>} schema
 * @returns {Record<string, unknown>}
 */
function createOpenAiStructuredSchema(schema) {
  const omittedKeys = new Set(['$schema', '$id', 'title', 'description', 'minimum', 'maximum']);
  const sanitizeValue = (value) => {
    if (Array.isArray(value)) {
      return value.map(sanitizeValue);
    }
    if (!isRecord(value)) {
      return value;
    }
    /** @type {Record<string, unknown>} */
    const sanitized = {};
    for (const [key, rawValue] of Object.entries(value)) {
      if (omittedKeys.has(key)) {
        continue;
      }
      if (key === 'const') {
        sanitized.enum = [rawValue];
        continue;
      }
      sanitized[key] = sanitizeValue(rawValue);
    }
    return sanitized;
  };
  return sanitizeValue(schema);
}

/**
 * OpenAI 请求采用显式重试；失败时保留状态码和响应体，便于定位网关或模型问题。
 *
 * @param {string} url
 * @param {string} apiKey
 * @param {Record<string, unknown>} body
 * @returns {Promise<Record<string, unknown>>}
 */
async function postOpenAIResponse(url, apiKey, body) {
  const maxAttempts = 3;
  /** @type {unknown} */
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const responseText = await response.text();
      if (!response.ok) {
        throw new Error(`OpenAI request failed. status=${response.status}; url=${url}; body=${summarizeHttpBody(responseText, 2000)}`);
      }
      return parseOpenAiResponseJson(url, response.status, responseText);
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        console.warn(JSON.stringify({ level: 'warn', event: 'openai_retry', attempt, message: getErrorMessage(error) }));
      }
    }
  }
  throw new Error(`OpenAI request failed after ${maxAttempts} attempts. ${getErrorMessage(lastError)}`);
}

/**
 * 兼容 Responses API 的常见返回形态，提取模型最终文本。
 *
 * @param {Record<string, unknown>} response
 * @returns {string}
 */
function parseOpenAiResponseJson(url, status, responseText) {
  try {
    return JSON.parse(responseText);
  } catch (error) {
    throw new Error(`OpenAI response body is not valid JSON. status=${status}; url=${url}; body=${summarizeHttpBody(responseText, 2000)}; parseError=${getErrorMessage(error)}`);
  }
}

function summarizeHttpBody(body, maxLength) {
  const normalized = body.replace(/\s+/g, ' ').trim();
  const summary = normalized || '<empty>';
  return summary.length > maxLength ? `${summary.slice(0, maxLength)}...` : summary;
}

function extractResponseText(response) {
  if (typeof response.output_text === 'string') {
    return response.output_text;
  }
  const output = Array.isArray(response.output) ? response.output : [];
  const chunks = [];
  for (const item of output) {
    if (!isRecord(item)) {
      continue;
    }
    const content = Array.isArray(item.content) ? item.content : [];
    for (const part of content) {
      if (isRecord(part) && typeof part.text === 'string') {
        chunks.push(part.text);
      }
    }
  }
  const text = chunks.join('');
  if (text.trim() === '') {
    throw new Error(`OpenAI response does not contain output text: ${JSON.stringify(response).slice(0, 1000)}`);
  }
  return text;
}

/**
 * 解析 OpenAI 兼容网关配置。中转站通常只需要把 base url 指向兼容 /v1 地址。
 *
 * @param {Record<string, string | boolean | undefined>} values
 * @returns {{ apiKey: string; baseUrl: string; model: string; imageDetail: string }}
 */
function resolveOpenAiConfig(values) {
  const apiKey = resolveStringOption(
    values['openai-api-key'],
    process.env.DESIGN_OPENAI_API_KEY ?? process.env.OPENAI_API_KEY ?? process.env.OPENAI_PROXY_API_KEY ?? ''
  );
  if (!apiKey) {
    throw new Error('PNG/JPG extraction requires an OpenAI-compatible API key. Set DESIGN_OPENAI_API_KEY or OPENAI_API_KEY, or export SVG/PDF.');
  }

  return {
    apiKey,
    baseUrl: resolveStringOption(
      values['openai-base-url'],
      process.env.DESIGN_OPENAI_BASE_URL ??
        process.env.OPENAI_BASE_URL ??
        process.env.OPENAI_API_BASE ??
        process.env.OPENAI_API_HOST ??
        process.env.OPENAI_PROXY_BASE_URL ??
        DEFAULT_OPENAI_BASE_URL
    ),
    model: resolveStringOption(values.model, process.env.OPENAI_DESIGN_MODEL ?? process.env.DESIGN_OPENAI_MODEL ?? process.env.OPENAI_MODEL ?? DEFAULT_OPENAI_MODEL),
    imageDetail: resolveStringOption(values['image-detail'], process.env.OPENAI_IMAGE_DETAIL ?? process.env.DESIGN_OPENAI_IMAGE_DETAIL ?? DEFAULT_IMAGE_DETAIL)
  };
}

/**
 * 解析 SVG/XML 成轻量树结构；只覆盖设计导出 SVG 常见语法。
 *
 * @param {string} xml
 * @returns {XmlNode}
 */
function parseXml(xml) {
  const root = { tag: 'root', attrs: {}, children: [], text: '' };
  const stack = [root];
  const tagPattern = /<([^>]+)>/g;
  let lastIndex = 0;
  /** @type {RegExpExecArray | null} */
  let match = tagPattern.exec(xml);
  while (match) {
    const rawText = xml.slice(lastIndex, match.index);
    appendText(stack[stack.length - 1], decodeXmlText(rawText));

    const rawTag = match[1].trim();
    if (rawTag.startsWith('!--') || rawTag.startsWith('?') || rawTag.startsWith('!DOCTYPE')) {
      lastIndex = tagPattern.lastIndex;
      match = tagPattern.exec(xml);
      continue;
    }
    if (rawTag.startsWith('/')) {
      const closingTag = rawTag.slice(1).trim().toLowerCase();
      while (stack.length > 1 && stack[stack.length - 1].tag.toLowerCase() !== closingTag) {
        stack.pop();
      }
      if (stack.length > 1) {
        stack.pop();
      }
    } else {
      const selfClosing = rawTag.endsWith('/');
      const normalizedTag = selfClosing ? rawTag.slice(0, -1).trim() : rawTag;
      const tagNameMatch = normalizedTag.match(/^([^\s/]+)/);
      if (tagNameMatch) {
        const tagName = tagNameMatch[1];
        const attrsText = normalizedTag.slice(tagName.length);
        const node = { tag: tagName, attrs: parseAttributes(attrsText), children: [], text: '' };
        stack[stack.length - 1].children.push(node);
        if (!selfClosing) {
          stack.push(node);
        }
      }
    }
    lastIndex = tagPattern.lastIndex;
    match = tagPattern.exec(xml);
  }
  appendText(stack[stack.length - 1], decodeXmlText(xml.slice(lastIndex)));
  return root;
}

/**
 * 解析 XML/SVG 属性，支持单双引号和少量未加引号的导出格式。
 *
 * @param {string} attrsText
 * @returns {Record<string, string>}
 */
function parseAttributes(attrsText) {
  /** @type {Record<string, string>} */
  const attrs = {};
  const attrPattern = /([:@\w.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>/]+))/g;
  /** @type {RegExpExecArray | null} */
  let match = attrPattern.exec(attrsText);
  while (match) {
    attrs[match[1]] = decodeXmlText(match[2] ?? match[3] ?? match[4] ?? '');
    match = attrPattern.exec(attrsText);
  }
  return attrs;
}

/**
 * 递归提取 SVG 子节点，并把 children 存为节点 id 引用，降低 JSON 体积。
 *
 * @param {XmlNode} xmlNode
 * @param {string} parentId
 * @param {DesignNode[]} nodes
 * @param {{ x: number; y: number; scaleX: number; scaleY: number }} transform
 */
function walkSvgChildren(xmlNode, parentId, nodes, transform) {
  for (const child of xmlNode.children) {
    const tag = child.tag.toLowerCase();
    if (tag === 'defs' || tag === 'style' || tag === 'metadata') {
      continue;
    }
    const childTransform = mergeTransform(transform, parseTransform(child.attrs.transform));
    const id = `svg-node-${nodes.length}`;
    const text = tag === 'text' || tag === 'tspan' ? collectText(child) : null;
    const style = extractSvgStyle(child.attrs, tag);
    const bbox = computeSvgBBox(child, childTransform, text, style);
    const role = inferNodeRole(tag, text, bbox, style);
    const node = createDesignNode(id, parentId, child.attrs.id ?? child.attrs['data-name'] ?? child.attrs.name ?? tag, role, bbox, text, style, tag, bbox.width > 0 || text ? 0.78 : 0.45);
    node.componentHint = inferComponentHint(node);
    nodes.push(node);
    const parent = nodes.find((item) => item.id === parentId);
    if (parent) {
      parent.children.push(id);
    }
    walkSvgChildren(child, id, nodes, childTransform);
  }
}

/**
 * 从 SVG 基础属性估算节点 bbox；复杂 path 只能从 d 中解析粗略范围。
 *
 * @param {XmlNode} node
 * @param {{ x: number; y: number; scaleX: number; scaleY: number }} transform
 * @param {string | null} text
 * @param {DesignStyle} style
 * @returns {BBox}
 */
function computeSvgBBox(node, transform, text, style) {
  const tag = node.tag.toLowerCase();
  const attrs = node.attrs;
  if (tag === 'rect' || tag === 'image' || tag === 'svg' || tag === 'foreignobject') {
    return applyTransform({ x: parseSvgLength(attrs.x), y: parseSvgLength(attrs.y), width: parseSvgLength(attrs.width), height: parseSvgLength(attrs.height) }, transform);
  }
  if (tag === 'circle') {
    const cx = parseSvgLength(attrs.cx);
    const cy = parseSvgLength(attrs.cy);
    const r = parseSvgLength(attrs.r);
    return applyTransform({ x: cx - r, y: cy - r, width: r * 2, height: r * 2 }, transform);
  }
  if (tag === 'ellipse') {
    const cx = parseSvgLength(attrs.cx);
    const cy = parseSvgLength(attrs.cy);
    const rx = parseSvgLength(attrs.rx);
    const ry = parseSvgLength(attrs.ry);
    return applyTransform({ x: cx - rx, y: cy - ry, width: rx * 2, height: ry * 2 }, transform);
  }
  if (tag === 'line') {
    const x1 = parseSvgLength(attrs.x1);
    const y1 = parseSvgLength(attrs.y1);
    const x2 = parseSvgLength(attrs.x2);
    const y2 = parseSvgLength(attrs.y2);
    return applyTransform({ x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) }, transform);
  }
  if (tag === 'text' || tag === 'tspan') {
    const x = parseSvgLength(attrs.x);
    const y = parseSvgLength(attrs.y);
    const fontSize = style.fontSize ?? 14;
    const width = Math.max(0, (text ?? '').length * fontSize * 0.58);
    const height = fontSize * 1.35;
    return applyTransform({ x, y: Math.max(0, y - height), width, height }, transform);
  }
  if (tag === 'path' && attrs.d) {
    return applyTransform(estimatePathBBox(attrs.d), transform);
  }
  return applyTransform({ x: parseSvgLength(attrs.x), y: parseSvgLength(attrs.y), width: parseSvgLength(attrs.width), height: parseSvgLength(attrs.height) }, transform);
}

/**
 * 回填 group/frame 的范围，便于 overlay 和 MCP 能定位容器。
 *
 * @param {DesignNode[]} nodes
 */
function backfillGroupBounds(nodes) {
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index];
    if (node.children.length === 0 || node.bboxPx.width > 0 || node.bboxPx.height > 0) {
      continue;
    }
    const childBoxes = node.children.map((childId) => nodes.find((item) => item.id === childId)?.bboxPx).filter(isBBoxWithArea);
    if (childBoxes.length > 0) {
      node.bboxPx = unionBBoxes(childBoxes);
      node.confidence = Math.max(node.confidence, 0.68);
    }
  }
}

/**
 * 从 SVG 属性和 style 声明提取可复用样式。
 *
 * @param {Record<string, string>} attrs
 * @param {string} tag
 * @returns {DesignStyle}
 */
function extractSvgStyle(attrs, tag) {
  const style = parseStyleDeclarations(attrs.style ?? '');
  const fill = valueFromAttrs(attrs, style, 'fill');
  const stroke = valueFromAttrs(attrs, style, 'stroke');
  const fontSize = parseSvgLength(valueFromAttrs(attrs, style, 'font-size'));
  const radius = parseSvgLength(attrs.rx ?? attrs.ry ?? style['border-radius']);
  return {
    fontFamily: valueFromAttrs(attrs, style, 'font-family') || null,
    fontSize: fontSize > 0 ? fontSize : null,
    fontWeight: valueFromAttrs(attrs, style, 'font-weight') || null,
    lineHeight: parseOptionalNumber(valueFromAttrs(attrs, style, 'line-height')),
    color: tag === 'text' || tag === 'tspan' ? normalizeColor(fill) : null,
    background: tag !== 'text' && tag !== 'tspan' ? normalizeColor(fill) : null,
    border: stroke && stroke !== 'none' ? `${stroke} ${valueFromAttrs(attrs, style, 'stroke-width') || '1'}` : null,
    radius: radius > 0 ? radius : null,
    shadow: null,
    opacity: parseOptionalNumber(valueFromAttrs(attrs, style, 'opacity'))
  };
}

/**
 * 创建符合 schema 的节点，保证所有字段显式存在。
 *
 * @param {string} id
 * @param {string | null} parentId
 * @param {string} name
 * @param {string} role
 * @param {BBox} bboxPx
 * @param {string | null} text
 * @param {DesignStyle} style
 * @param {string} componentHintSeed
 * @param {number} confidence
 * @returns {DesignNode}
 */
function createDesignNode(id, parentId, name, role, bboxPx, text, style, componentHintSeed, confidence) {
  const node = {
    id,
    parentId,
    name,
    role,
    bboxPx: normalizeBBox(bboxPx),
    text: text && text.trim() !== '' ? text.trim() : null,
    style,
    layout: emptyLayout(),
    children: [],
    componentHint: null,
    confidence: clampConfidence(confidence)
  };
  node.componentHint = inferComponentHint({ ...node, name: componentHintSeed || name });
  return node;
}

/**
 * 汇总最终文档，确保本地解析和视觉解析输出同一份契约。
 *
 * @param {{ type: string; mimeType: string; width: number; height: number }} sourceInfo
 * @param {string} background
 * @param {DesignNode[]} nodes
 * @param {DesignDocument['tables']} tables
 * @param {DesignDocument['tokens']} tokens
 * @param {string} method
 * @param {number} confidence
 * @param {string[]} notes
 * @returns {DesignDocument}
 */
function createDesignDocument(sourceInfo, background, nodes, tables, tokens, method, confidence, notes) {
  return {
    schemaVersion: SCHEMA_VERSION,
    sourceFile: {
      path: '',
      type: sourceInfo.type,
      mimeType: sourceInfo.mimeType,
      width: sourceInfo.width,
      height: sourceInfo.height
    },
    canvas: {
      width: sourceInfo.width,
      height: sourceInfo.height,
      scale: 1,
      background
    },
    tokens,
    nodes,
    tables,
    confidence: {
      overall: clampConfidence(confidence),
      extractionMethod: method,
      notes
    }
  };
}

/**
 * 用复制后的 source 路径覆盖模型输出，防止模型生成虚构文件路径或画布尺寸。
 *
 * @param {DesignDocument} design
 * @param {string} copiedSourcePath
 * @param {{ type: string; mimeType: string; width: number; height: number }} sourceInfo
 * @param {string} extension
 * @returns {DesignDocument}
 */
function normalizeDesignDocument(design, copiedSourcePath, sourceInfo, extension) {
  const normalized = design;
  normalized.schemaVersion = SCHEMA_VERSION;
  normalized.sourceFile = {
    path: path.relative(process.cwd(), copiedSourcePath).replace(/\\/g, '/'),
    type: extension.slice(1),
    mimeType: sourceInfo.mimeType,
    width: sourceInfo.width,
    height: sourceInfo.height
  };
  normalized.canvas = {
    width: sourceInfo.width,
    height: sourceInfo.height,
    scale: normalized.canvas?.scale || 1,
    background: normalized.canvas?.background || '#ffffff'
  };
  normalized.nodes = Array.isArray(normalized.nodes) ? normalized.nodes.map(normalizeNode) : [];
  normalized.tables = Array.isArray(normalized.tables) ? normalized.tables.map(normalizeTable) : [];
  normalized.tokens = normalizeTokens(normalized.tokens);
  normalized.confidence = {
    overall: clampConfidence(normalized.confidence?.overall ?? 0.5),
    extractionMethod: normalized.confidence?.extractionMethod || 'unknown',
    notes: Array.isArray(normalized.confidence?.notes) ? normalized.confidence.notes.map(String) : []
  };
  return normalized;
}

/**
 * 对输出做轻量 schema 校验，避免坏 JSON 被后续 Codex/MCP 当成可信设计数据。
 *
 * @param {DesignDocument} design
 */
function validateDesignDocument(design) {
  const errors = [];
  if (design.schemaVersion !== SCHEMA_VERSION) {
    errors.push('schemaVersion must be 1.0.0');
  }
  if (!design.sourceFile.path || design.sourceFile.width <= 0 || design.sourceFile.height <= 0) {
    errors.push('sourceFile path/width/height is invalid');
  }
  if (!Array.isArray(design.nodes)) {
    errors.push('nodes must be an array');
  }
  for (const node of design.nodes) {
    if (!node.id || !node.bboxPx || typeof node.confidence !== 'number') {
      errors.push(`invalid node: ${JSON.stringify(node).slice(0, 200)}`);
    }
  }
  if (errors.length > 0) {
    throw new Error(`Design JSON validation failed: ${errors.join('; ')}`);
  }
}

/**
 * 生成覆盖层校准页，帮助人工检查主要元素位置是否偏离源图。
 *
 * @param {DesignDocument} design
 * @param {string} sourceFileName
 * @returns {string}
 */
function createOverlayHtml(design, sourceFileName) {
  const mediaHtml = design.sourceFile.type === 'pdf'
    ? `<embed class="source-media" src="./${escapeHtml(sourceFileName)}" type="application/pdf" />`
    : `<img class="source-media" src="./${escapeHtml(sourceFileName)}" alt="design source" />`;
  const boxes = design.nodes
    .filter((node) => node.bboxPx.width > 0 && node.bboxPx.height > 0)
    .map((node) => {
      const color = overlayColor(node.role, node.confidence);
      const title = `${node.name}${node.text ? `: ${node.text}` : ''} (${Math.round(node.confidence * 100)}%)`;
      return `<button class="node-box node-${escapeHtml(node.role)}" title="${escapeHtml(title)}" style="left:${node.bboxPx.x}px;top:${node.bboxPx.y}px;width:${node.bboxPx.width}px;height:${node.bboxPx.height}px;border-color:${color};color:${color};">
        <span>${escapeHtml(node.role)}</span>
      </button>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Design Overlay - ${escapeHtml(design.sourceFile.path)}</title>
  <style>
    body { margin: 0; font-family: Arial, "Microsoft YaHei", sans-serif; background: #f5f7fb; color: #1f2937; }
    .toolbar { position: sticky; top: 0; z-index: 10; display: flex; gap: 16px; align-items: center; padding: 10px 14px; background: rgba(255,255,255,.94); border-bottom: 1px solid #d9e2ef; }
    .stage { position: relative; width: ${design.canvas.width}px; height: ${design.canvas.height}px; margin: 24px; background: ${escapeHtml(design.canvas.background)}; box-shadow: 0 8px 28px rgba(15,23,42,.12); }
    .source-media { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; border: 0; }
    .node-box { position: absolute; padding: 0; margin: 0; background: rgba(255,255,255,.06); border: 1px solid; border-radius: 2px; font-size: 10px; line-height: 1; cursor: pointer; overflow: hidden; }
    .node-box:hover { background: rgba(37, 99, 235, .12); z-index: 5; }
    .node-box span { position: absolute; left: 2px; top: 2px; padding: 1px 3px; background: rgba(255,255,255,.88); border-radius: 2px; }
    label { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
  </style>
</head>
<body>
  <div class="toolbar">
    <strong>${escapeHtml(design.sourceFile.path)}</strong>
    <label><input id="toggleSource" type="checkbox" checked /> 源图</label>
    <label><input id="toggleBoxes" type="checkbox" checked /> 识别框</label>
    <span>方法: ${escapeHtml(design.confidence.extractionMethod)} / 置信度: ${Math.round(design.confidence.overall * 100)}%</span>
  </div>
  <main class="stage">
    ${mediaHtml}
    <div id="boxes">${boxes}</div>
  </main>
  <script>
    const source = document.querySelector('.source-media');
    const boxes = document.querySelector('#boxes');
    document.querySelector('#toggleSource').addEventListener('change', (event) => {
      source.style.display = event.target.checked ? 'block' : 'none';
    });
    document.querySelector('#toggleBoxes').addEventListener('change', (event) => {
      boxes.style.display = event.target.checked ? 'block' : 'none';
    });
  </script>
</body>
</html>
`;
}

/**
 * 从可见文本和节点坐标中推断简单表格结构。
 *
 * @param {DesignNode[]} nodes
 * @returns {DesignDocument['tables']}
 */
function inferTables(nodes) {
  const textNodes = nodes.filter((node) => node.text && node.bboxPx.width >= 0 && node.bboxPx.height >= 0);
  const headerKeywords = ['应用信息', 'APPID', '状态', '授权方式', '创建时间', '操作'];
  const headerNodes = textNodes.filter((node) => headerKeywords.includes(node.text ?? ''));
  if (headerNodes.length < 3) {
    return [];
  }
  const sortedHeaders = [...headerNodes].sort((left, right) => left.bboxPx.x - right.bboxPx.x);
  const bbox = unionBBoxes(textNodes.map((node) => node.bboxPx));
  const columns = sortedHeaders.map((node, index) => {
    const nextNode = sortedHeaders[index + 1];
    const width = nextNode ? Math.max(40, nextNode.bboxPx.x - node.bboxPx.x) : Math.max(80, bbox.x + bbox.width - node.bboxPx.x);
    return { name: node.text ?? node.name, x: node.bboxPx.x, width, componentHint: inferTableColumnHint(node.text ?? '') };
  });
  const rows = groupTextRows(textNodes, sortedHeaders[0].bboxPx.y + sortedHeaders[0].bboxPx.height + 8);
  return [
    {
      id: 'table-1',
      name: '识别表格',
      bboxPx: bbox,
      columns,
      rows,
      confidence: 0.72
    }
  ];
}

/**
 * 收集设计 token，让后续页面实现优先复用真实颜色、字号和圆角。
 *
 * @param {DesignNode[]} nodes
 * @returns {DesignDocument['tokens']}
 */
function collectTokens(nodes) {
  const colors = uniqueTokens(nodes.flatMap((node) => [node.style.color, node.style.background, node.style.border?.split(' ')[0] ?? null]).filter(isNonEmptyString));
  const fonts = uniqueTokens(nodes.map((node) => node.style.fontFamily).filter(isNonEmptyString));
  const fontSizes = uniqueNumbers(nodes.map((node) => node.style.fontSize).filter(isFiniteNumber));
  const radii = uniqueNumbers(nodes.map((node) => node.style.radius).filter(isFiniteNumber));
  const spacing = uniqueNumbers(collectSpacingValues(nodes));
  const shadows = uniqueTokens(nodes.map((node) => node.style.shadow).filter(isNonEmptyString));
  return {
    colors: colors.map((value) => ({ value, usage: 'detected-color', confidence: 0.78 })),
    fonts: fonts.map((family) => ({ family, usage: 'detected-font', confidence: 0.72 })),
    fontSizes: fontSizes.map((value) => ({ value, usage: 'detected-font-size', confidence: 0.76 })),
    spacing: spacing.map((value) => ({ value, usage: 'detected-gap', confidence: 0.58 })),
    radii: radii.map((value) => ({ value, usage: 'detected-radius', confidence: 0.76 })),
    shadows: shadows.map((value) => ({ value, usage: 'detected-shadow', confidence: 0.64 }))
  };
}

function normalizeNode(node) {
  return {
    id: String(node.id),
    parentId: node.parentId === null || node.parentId === undefined ? null : String(node.parentId),
    name: String(node.name ?? node.id),
    role: String(node.role ?? 'unknown'),
    bboxPx: normalizeBBox(node.bboxPx),
    text: node.text === null || node.text === undefined ? null : String(node.text),
    style: normalizeStyle(node.style),
    layout: normalizeLayout(node.layout),
    children: Array.isArray(node.children) ? node.children.map(String) : [],
    componentHint: node.componentHint === null || node.componentHint === undefined ? null : String(node.componentHint),
    confidence: clampConfidence(node.confidence ?? 0.5)
  };
}

function normalizeTable(table) {
  return {
    id: String(table.id ?? 'table'),
    name: String(table.name ?? 'table'),
    bboxPx: normalizeBBox(table.bboxPx),
    columns: Array.isArray(table.columns)
      ? table.columns.map((column) => ({
          name: String(column.name ?? ''),
          x: finiteOrZero(column.x),
          width: finiteOrZero(column.width),
          componentHint: column.componentHint === undefined || column.componentHint === null ? null : String(column.componentHint)
        }))
      : [],
    rows: Array.isArray(table.rows)
      ? table.rows.map((row) => ({
          y: finiteOrZero(row.y),
          height: finiteOrZero(row.height),
          cells: Array.isArray(row.cells) ? row.cells.map(String) : []
        }))
      : [],
    confidence: clampConfidence(table.confidence ?? 0.5)
  };
}

function normalizeTokens(tokens) {
  const safeTokens = isRecord(tokens) ? tokens : {};
  return {
    colors: Array.isArray(safeTokens.colors) ? safeTokens.colors : [],
    fonts: Array.isArray(safeTokens.fonts) ? safeTokens.fonts : [],
    fontSizes: Array.isArray(safeTokens.fontSizes) ? safeTokens.fontSizes : [],
    spacing: Array.isArray(safeTokens.spacing) ? safeTokens.spacing : [],
    radii: Array.isArray(safeTokens.radii) ? safeTokens.radii : [],
    shadows: Array.isArray(safeTokens.shadows) ? safeTokens.shadows : []
  };
}

function normalizeStyle(style) {
  const safeStyle = isRecord(style) ? style : {};
  return {
    fontFamily: optionalString(safeStyle.fontFamily),
    fontSize: optionalNumber(safeStyle.fontSize),
    fontWeight: optionalString(safeStyle.fontWeight),
    lineHeight: optionalNumber(safeStyle.lineHeight),
    color: optionalString(safeStyle.color),
    background: optionalString(safeStyle.background),
    border: optionalString(safeStyle.border),
    radius: optionalNumber(safeStyle.radius),
    shadow: optionalString(safeStyle.shadow),
    opacity: optionalNumber(safeStyle.opacity)
  };
}

function normalizeLayout(layout) {
  const safeLayout = isRecord(layout) ? layout : {};
  const padding = isRecord(safeLayout.padding) ? safeLayout.padding : {};
  return {
    display: optionalString(safeLayout.display),
    direction: optionalString(safeLayout.direction),
    gap: optionalNumber(safeLayout.gap),
    padding: {
      top: optionalNumber(padding.top),
      right: optionalNumber(padding.right),
      bottom: optionalNumber(padding.bottom),
      left: optionalNumber(padding.left)
    },
    align: optionalString(safeLayout.align),
    justify: optionalString(safeLayout.justify)
  };
}

function emptyStyle() {
  return {
    fontFamily: null,
    fontSize: null,
    fontWeight: null,
    lineHeight: null,
    color: null,
    background: null,
    border: null,
    radius: null,
    shadow: null,
    opacity: null
  };
}

function emptyLayout() {
  return {
    display: null,
    direction: null,
    gap: null,
    padding: { ...EMPTY_PADDING },
    align: null,
    justify: null
  };
}

function parseSvgLength(value) {
  if (typeof value !== 'string') {
    return 0;
  }
  const match = value.trim().match(/^-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

function parseOptionalNumber(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }
  const number = parseSvgLength(value);
  return Number.isFinite(number) ? number : null;
}

function optionalNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function optionalString(value) {
  return typeof value === 'string' && value !== '' ? value : null;
}

function finiteOrZero(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function parseViewBox(value) {
  if (typeof value !== 'string') {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const parts = value.trim().split(/\s+/).map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  return { x: parts[0], y: parts[1], width: parts[2], height: parts[3] };
}

function parseStyleDeclarations(styleText) {
  /** @type {Record<string, string>} */
  const declarations = {};
  for (const declaration of styleText.split(';')) {
    const [rawKey, ...rawValue] = declaration.split(':');
    if (rawKey && rawValue.length > 0) {
      declarations[rawKey.trim()] = rawValue.join(':').trim();
    }
  }
  return declarations;
}

function valueFromAttrs(attrs, style, key) {
  return attrs[key] ?? style[key] ?? '';
}

function parseTransform(value) {
  if (typeof value !== 'string') {
    return { x: 0, y: 0, scaleX: 1, scaleY: 1 };
  }
  const translate = value.match(/translate\(\s*(-?\d+(?:\.\d+)?)(?:[\s,]+(-?\d+(?:\.\d+)?))?/);
  const scale = value.match(/scale\(\s*(-?\d+(?:\.\d+)?)(?:[\s,]+(-?\d+(?:\.\d+)?))?/);
  return {
    x: translate ? Number(translate[1]) : 0,
    y: translate && translate[2] ? Number(translate[2]) : 0,
    scaleX: scale ? Number(scale[1]) : 1,
    scaleY: scale && scale[2] ? Number(scale[2]) : scale ? Number(scale[1]) : 1
  };
}

function mergeTransform(parent, current) {
  return {
    x: parent.x + current.x * parent.scaleX,
    y: parent.y + current.y * parent.scaleY,
    scaleX: parent.scaleX * current.scaleX,
    scaleY: parent.scaleY * current.scaleY
  };
}

function applyTransform(bbox, transform) {
  return normalizeBBox({
    x: bbox.x * transform.scaleX + transform.x,
    y: bbox.y * transform.scaleY + transform.y,
    width: bbox.width * transform.scaleX,
    height: bbox.height * transform.scaleY
  });
}

function estimatePathBBox(d) {
  const numbers = Array.from(d.matchAll(/-?\d+(?:\.\d+)?/g)).map((match) => Number(match[0]));
  if (numbers.length < 4) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const xs = [];
  const ys = [];
  for (let index = 0; index < numbers.length - 1; index += 2) {
    xs.push(numbers[index]);
    ys.push(numbers[index + 1]);
  }
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function inferNodeRole(tag, text, bbox, style) {
  const textValue = text?.trim() ?? '';
  if (textValue) {
    if (/新增|创建|保存|确定|取消|刷新|申请|提交|编辑|删除|查看/.test(textValue) && bbox.width >= 24) {
      return 'button';
    }
    if (/已上线|审核中|已下线|草稿|启用|禁用|成功|失败/.test(textValue)) {
      return 'tag';
    }
    if (/搜索|请输入|placeholder/i.test(textValue)) {
      return 'input';
    }
    return 'text';
  }
  if (tag === 'svg' || tag === 'g') {
    return 'group';
  }
  if (tag === 'image') {
    return 'image';
  }
  if (style.radius && style.radius >= 4 && bbox.height >= 24 && bbox.width >= 40) {
    return 'button';
  }
  if (tag === 'path' || tag === 'line' || tag === 'polyline' || tag === 'polygon') {
    return 'vector';
  }
  if (tag === 'rect' || tag === 'circle' || tag === 'ellipse') {
    return 'shape';
  }
  return 'unknown';
}

function inferComponentHint(node) {
  const text = node.text ?? node.name ?? '';
  if (node.role === 'button') {
    return 'el-button';
  }
  if (node.role === 'input' || /搜索|请输入|AppId|AppID/i.test(text)) {
    return 'el-input';
  }
  if (node.role === 'tag' || /已上线|审核中|已下线|草稿|启用|禁用/.test(text)) {
    return 'el-tag';
  }
  if (/表格|table/i.test(text) || node.role === 'table') {
    return 'el-table';
  }
  if (node.role === 'icon' || node.role === 'vector') {
    return 'lucide/iconify';
  }
  return null;
}

function inferTableColumnHint(name) {
  if (/状态/.test(name)) {
    return 'el-tag';
  }
  if (/操作/.test(name)) {
    return 'el-button-group';
  }
  return null;
}

function groupTextRows(textNodes, minY) {
  const rowCandidates = textNodes
    .filter((node) => node.bboxPx.y >= minY)
    .sort((left, right) => left.bboxPx.y - right.bboxPx.y || left.bboxPx.x - right.bboxPx.x);
  /** @type {Array<{ y: number; height: number; cells: string[] }>} */
  const rows = [];
  for (const node of rowCandidates) {
    const existing = rows.find((row) => Math.abs(row.y - node.bboxPx.y) <= 6);
    if (existing) {
      existing.cells.push(node.text ?? node.name);
      existing.height = Math.max(existing.height, node.bboxPx.height);
    } else {
      rows.push({ y: node.bboxPx.y, height: Math.max(1, node.bboxPx.height), cells: [node.text ?? node.name] });
    }
  }
  return rows.slice(0, 20);
}

function collectSpacingValues(nodes) {
  const values = [];
  const groups = new Map();
  for (const node of nodes) {
    if (!node.parentId || !isBBoxWithArea(node.bboxPx)) {
      continue;
    }
    const current = groups.get(node.parentId) ?? [];
    current.push(node);
    groups.set(node.parentId, current);
  }
  for (const siblings of groups.values()) {
    const sortedByX = [...siblings].sort((left, right) => left.bboxPx.x - right.bboxPx.x);
    const sortedByY = [...siblings].sort((left, right) => left.bboxPx.y - right.bboxPx.y);
    values.push(...collectAxisGaps(sortedByX, 'x'));
    values.push(...collectAxisGaps(sortedByY, 'y'));
  }
  return values.filter((value) => value > 0 && value <= 160);
}

function collectAxisGaps(nodes, axis) {
  const values = [];
  for (let index = 1; index < nodes.length; index += 1) {
    const previous = nodes[index - 1].bboxPx;
    const current = nodes[index].bboxPx;
    const gap = axis === 'x' ? current.x - (previous.x + previous.width) : current.y - (previous.y + previous.height);
    if (gap > 0) {
      values.push(Math.round(gap));
    }
  }
  return values;
}

function uniqueTokens(values) {
  return Array.from(new Set(values.map((value) => value.trim()).filter((value) => value !== '' && value !== 'none' && value !== 'transparent'))).slice(0, 80);
}

function uniqueNumbers(values) {
  return Array.from(new Set(values.map((value) => Math.round(value * 100) / 100))).filter((value) => value > 0).sort((left, right) => left - right).slice(0, 80);
}

function normalizeColor(value) {
  if (!value || value === 'none') {
    return null;
  }
  return value.trim();
}

function extractPdfText(content) {
  const strings = [];
  const literalPattern = /\(([^()]*)\)\s*Tj/g;
  /** @type {RegExpExecArray | null} */
  let match = literalPattern.exec(content);
  while (match) {
    const text = decodePdfLiteral(match[1]).trim();
    if (text) {
      strings.push(text);
    }
    match = literalPattern.exec(content);
  }
  return uniqueTokens(strings).slice(0, 120);
}

function decodePdfLiteral(value) {
  return value.replace(/\\([nrtbf()\\])/g, (_match, escaped) => {
    const map = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' };
    return map[escaped] ?? escaped;
  });
}

function collectText(node) {
  const parts = [];
  if (node.text.trim()) {
    parts.push(node.text.trim());
  }
  for (const child of node.children) {
    const text = collectText(child);
    if (text) {
      parts.push(text);
    }
  }
  return parts.join('').replace(/\s+/g, ' ').trim();
}

function appendText(node, text) {
  if (text.trim() !== '') {
    node.text += text;
  }
}

function decodeXmlText(value) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function normalizeBBox(bbox) {
  return {
    x: roundPx(finiteOrZero(bbox?.x)),
    y: roundPx(finiteOrZero(bbox?.y)),
    width: roundPx(Math.max(0, finiteOrZero(bbox?.width))),
    height: roundPx(Math.max(0, finiteOrZero(bbox?.height)))
  };
}

function roundPx(value) {
  return Math.round(value * 100) / 100;
}

function unionBBoxes(boxes) {
  const minX = Math.min(...boxes.map((box) => box.x));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxX = Math.max(...boxes.map((box) => box.x + box.width));
  const maxY = Math.max(...boxes.map((box) => box.y + box.height));
  return normalizeBBox({ x: minX, y: minY, width: maxX - minX, height: maxY - minY });
}

function isBBoxWithArea(value) {
  return Boolean(value && value.width > 0 && value.height > 0);
}

function clampConfidence(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0.5;
  }
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

function overlayColor(role, confidence) {
  if (confidence < 0.5) {
    return '#dc2626';
  }
  if (role === 'text') {
    return '#2563eb';
  }
  if (role === 'button' || role === 'input') {
    return '#059669';
  }
  if (role === 'table' || role === 'table-cell' || role === 'table-header') {
    return '#7c3aed';
  }
  return '#ea580c';
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(value) {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'design';
}

function resolveStringOption(value, fallback) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: getErrorMessage(error) }, null, 2));
  process.exitCode = 1;
});
