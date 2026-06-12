#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const PROTOCOL_VERSION = '2024-11-05';

/**
 * @typedef {{ schemaVersion: string; sourceFile: { path: string; type: string; width: number; height: number }; canvas: { width: number; height: number }; tokens: Record<string, unknown>; nodes: Array<Record<string, unknown>>; tables: Array<Record<string, unknown>>; confidence: Record<string, unknown> }} DesignDocument
 */

const serverState = {
  root: resolveRoot(process.argv.slice(2)),
  buffer: Buffer.alloc(0)
};

process.stdin.on('data', (chunk) => {
  serverState.buffer = Buffer.concat([serverState.buffer, chunk]);
  readFrames();
});

process.stdin.on('end', () => {
  process.exit(0);
});

/**
 * 解析命令行中的 design 根目录，默认只读取仓库内 design 目录。
 *
 * @param {string[]} argv
 * @returns {string}
 */
function resolveRoot(argv) {
  const rootIndex = argv.indexOf('--root');
  if (rootIndex >= 0 && argv[rootIndex + 1]) {
    return path.resolve(argv[rootIndex + 1]);
  }
  return path.resolve('design');
}

/**
 * 按 MCP stdio 的 Content-Length 帧格式读取消息。
 */
function readFrames() {
  while (true) {
    const headerEnd = serverState.buffer.indexOf('\r\n\r\n');
    if (headerEnd < 0) {
      return;
    }
    const header = serverState.buffer.slice(0, headerEnd).toString('utf8');
    const lengthMatch = header.match(/Content-Length:\s*(\d+)/i);
    if (!lengthMatch) {
      throw new Error(`Invalid MCP frame header: ${header}`);
    }
    const contentLength = Number(lengthMatch[1]);
    const frameEnd = headerEnd + 4 + contentLength;
    if (serverState.buffer.length < frameEnd) {
      return;
    }
    const payload = serverState.buffer.slice(headerEnd + 4, frameEnd).toString('utf8');
    serverState.buffer = serverState.buffer.slice(frameEnd);
    const parseResult = parsePayload(payload);
    if (!parseResult.ok) {
      writeResponse({
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: 'Parse error',
          data: {
            message: getErrorMessage(parseResult.error),
            payload: summarizeText(payload, 1000)
          }
        }
      });
      continue;
    }
    handleMessage(parseResult.value).catch((error) => {
      const requestId = readRequestId(parseResult.value);
      if (requestId !== undefined) {
        writeResponse({ jsonrpc: '2.0', id: requestId, error: { code: -32603, message: getErrorMessage(error) } });
      }
    });
  }
}

/**
 * 路由 MCP 基础握手、工具列表和工具调用。
 *
 * @param {Record<string, unknown>} message
 */
async function handleMessage(message) {
  const method = String(message.method ?? '');
  const id = message.id;
  if (method === 'notifications/initialized') {
    return;
  }
  if (method === 'initialize') {
    writeResponse({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: 'design-context-mcp', version: '1.0.0' }
      }
    });
    return;
  }
  if (method === 'tools/list') {
    writeResponse({ jsonrpc: '2.0', id, result: { tools: createToolDefinitions() } });
    return;
  }
  if (method === 'tools/call') {
    const params = isRecord(message.params) ? message.params : {};
    const name = String(params.name ?? '');
    const args = isRecord(params.arguments) ? params.arguments : {};
    const result = await callTool(name, args);
    writeResponse({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] } });
    return;
  }
  if (id !== undefined) {
    writeResponse({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unsupported method: ${method}` } });
  }
}

/**
 * 定义 Codex 可发现的只读设计上下文工具。
 *
 * @returns {Array<Record<string, unknown>>}
 */
function createToolDefinitions() {
  return [
    {
      name: 'list_designs',
      description: 'List available design.json files under the configured design root.',
      inputSchema: { type: 'object', additionalProperties: false, properties: {} }
    },
    {
      name: 'get_design_tokens',
      description: 'Read tokens and canvas metadata for a design.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['designName'],
        properties: { designName: { type: 'string' } }
      }
    },
    {
      name: 'get_component_tree',
      description: 'Read a compact node tree for a design.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['designName'],
        properties: { designName: { type: 'string' } }
      }
    },
    {
      name: 'get_node_detail',
      description: 'Read full detail for one design node by id.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['designName', 'nodeId'],
        properties: {
          designName: { type: 'string' },
          nodeId: { type: 'string' }
        }
      }
    }
  ];
}

/**
 * 执行只读工具调用，所有路径都限制在 design 根目录下。
 *
 * @param {string} name
 * @param {Record<string, unknown>} args
 * @returns {Promise<unknown>}
 */
async function callTool(name, args) {
  if (name === 'list_designs') {
    return listDesigns();
  }
  if (name === 'get_design_tokens') {
    const design = await readDesignByName(String(args.designName ?? ''));
    return { sourceFile: design.sourceFile, canvas: design.canvas, tokens: design.tokens, confidence: design.confidence };
  }
  if (name === 'get_component_tree') {
    const design = await readDesignByName(String(args.designName ?? ''));
    return { sourceFile: design.sourceFile, nodes: compactNodes(design.nodes), tables: design.tables, confidence: design.confidence };
  }
  if (name === 'get_node_detail') {
    const design = await readDesignByName(String(args.designName ?? ''));
    const node = design.nodes.find((item) => item.id === args.nodeId);
    if (!node) {
      throw new Error(`Node not found: ${String(args.nodeId)}`);
    }
    return node;
  }
  throw new Error(`Unknown tool: ${name}`);
}

/**
 * 遍历 design 根目录，列出所有可用 design.json。
 *
 * @returns {Promise<Array<Record<string, unknown>>>}
 */
async function listDesigns() {
  const files = await findDesignFiles(serverState.root);
  const designs = [];
  for (const file of files) {
    const design = await readDesignFile(file);
    designs.push({
      name: path.basename(path.dirname(file)),
      path: path.relative(process.cwd(), file).replace(/\\/g, '/'),
      sourceFile: design.sourceFile,
      canvas: design.canvas,
      confidence: design.confidence
    });
  }
  return designs;
}

/**
 * 通过目录名或 JSON 路径读取设计文件，防止路径穿越到仓库外。
 *
 * @param {string} designName
 * @returns {Promise<DesignDocument>}
 */
async function readDesignByName(designName) {
  if (!designName.trim()) {
    throw new Error('designName is required.');
  }
  const candidate = designName.endsWith('.json') ? path.resolve(serverState.root, designName) : path.resolve(serverState.root, designName, 'design.json');
  if (!isPathInsideRoot(candidate, serverState.root)) {
    throw new Error(`Design path escapes root: ${designName}`);
  }
  return readDesignFile(candidate);
}

/**
 * 读取并做最小字段校验，避免 MCP 返回损坏设计数据。
 *
 * @param {string} filePath
 * @returns {Promise<DesignDocument>}
 */
async function readDesignFile(filePath) {
  const content = await readFile(filePath, 'utf8');
  const design = JSON.parse(content);
  if (!design.schemaVersion || !Array.isArray(design.nodes)) {
    throw new Error(`Invalid design JSON: ${filePath}`);
  }
  return design;
}

/**
 * 递归查找 design.json 文件。
 *
 * @param {string} directory
 * @returns {Promise<string[]>}
 */
async function findDesignFiles(directory) {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        files.push(...(await findDesignFiles(entryPath)));
      } else if (entry.isFile() && entry.name === 'design.json') {
        files.push(entryPath);
      }
    }
    return files;
  } catch (error) {
    if (getErrorCode(error) === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

/**
 * 输出精简节点树，避免 Codex 一次加载过多样式细节。
 *
 * @param {Array<Record<string, unknown>>} nodes
 * @returns {Array<Record<string, unknown>>}
 */
function compactNodes(nodes) {
  return nodes.map((node) => ({
    id: node.id,
    parentId: node.parentId,
    name: node.name,
    role: node.role,
    bboxPx: node.bboxPx,
    text: node.text,
    children: node.children,
    componentHint: node.componentHint,
    confidence: node.confidence
  }));
}

/**
 * 判断目标路径是否严格位于根目录内，避免 startsWith 误判相邻目录。
 *
 * @param {string} candidate
 * @param {string} root
 * @returns {boolean}
 */
function isPathInsideRoot(candidate, root) {
  const relative = path.relative(root, candidate);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

/**
 * 写出 MCP stdio 帧。
 *
 * @param {Record<string, unknown>} message
 */
function writeResponse(message) {
  const payload = Buffer.from(JSON.stringify(message), 'utf8');
  process.stdout.write(`Content-Length: ${payload.length}\r\n\r\n`);
  process.stdout.write(payload);
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parsePayload(payload) {
  try {
    return { ok: true, value: JSON.parse(payload) };
  } catch (error) {
    return { ok: false, error };
  }
}

function readRequestId(message) {
  return isRecord(message) && Object.hasOwn(message, 'id') ? message.id : undefined;
}

function summarizeText(value, maxLength) {
  const normalized = value.replace(/\s+/g, ' ').trim();
  const summary = normalized || '<empty>';
  return summary.length > maxLength ? `${summary.slice(0, maxLength)}...` : summary;
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function getErrorCode(error) {
  return isRecord(error) && typeof error.code === 'string' ? error.code : '';
}
