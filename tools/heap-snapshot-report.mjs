import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const nodeFieldNames = ['type', 'name', 'id', 'self_size', 'edge_count', 'detachedness'];
const edgeFieldNames = ['type', 'name_or_index', 'to_node'];
const knownExtensionNames = new Map([
  ['pkgccpejnmalmdinmhkkfafefagiiiad', 'FeHelper'],
  ['modkelfkcfjpgbfmnbnllalkiogfofhb', 'Read Frog'],
  ['mclkkofklkfljcocdinagocijmpgbhab', 'Google Input Tools']
]);

const options = parseCliOptions(process.argv.slice(2));

if (options.help) {
  printHelp();
  process.exit(0);
}

const snapshotPath = resolveSnapshotPath(options);
const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));
const access = createSnapshotAccess(snapshot);
const report = createHeapSnapshotReport(snapshotPath, snapshot, access, options);

if (options.jsonPath) {
  writeFileSync(resolve(repoRoot, options.jsonPath), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
}

if (options.markdownPath) {
  writeFileSync(resolve(repoRoot, options.markdownPath), createMarkdownReport(report), 'utf8');
}

if (!options.quiet) {
  console.log(JSON.stringify(report, null, 2));
}

function parseCliOptions(args) {
  const parsed = {
    snapshotPath: '',
    jsonPath: '',
    markdownPath: '',
    topCount: 20,
    retainerDepth: 4,
    retainerTargetCount: 8,
    quiet: false,
    help: false
  };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--') {
      continue;
    } else if (arg === '--help' || arg === '-h') {
      parsed.help = true;
    } else if (arg === '--json') {
      parsed.jsonPath = readRequiredArg(args, index, arg);
      index += 1;
    } else if (arg === '--markdown') {
      parsed.markdownPath = readRequiredArg(args, index, arg);
      index += 1;
    } else if (arg === '--top') {
      parsed.topCount = Number(readRequiredArg(args, index, arg));
      index += 1;
    } else if (arg === '--retainer-depth') {
      parsed.retainerDepth = Number(readRequiredArg(args, index, arg));
      index += 1;
    } else if (arg === '--retainer-targets') {
      parsed.retainerTargetCount = Number(readRequiredArg(args, index, arg));
      index += 1;
    } else if (arg === '--quiet') {
      parsed.quiet = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!parsed.snapshotPath) {
      parsed.snapshotPath = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }
  return parsed;
}

function readRequiredArg(args, index, optionName) {
  const value = args[index + 1];
  if (!value || value.startsWith('-')) {
    throw new Error(`${optionName} requires a value`);
  }
  return value;
}

function resolveSnapshotPath(parsedOptions) {
  if (!parsedOptions.snapshotPath) {
    throw new Error('Missing heap snapshot path. Run with --help for usage.');
  }
  const candidate = resolve(repoRoot, parsedOptions.snapshotPath);
  if (!existsSync(candidate)) {
    throw new Error(`Heap snapshot not found: ${candidate}`);
  }
  return candidate;
}

function createSnapshotAccess(heapSnapshot) {
  const nodeFields = heapSnapshot.snapshot.meta.node_fields;
  const edgeFields = heapSnapshot.snapshot.meta.edge_fields;
  const access = {
    nodes: heapSnapshot.nodes,
    edges: heapSnapshot.edges,
    strings: heapSnapshot.strings,
    nodeTypes: heapSnapshot.snapshot.meta.node_types[0],
    edgeTypes: heapSnapshot.snapshot.meta.edge_types[0],
    nodeStep: nodeFields.length,
    edgeStep: edgeFields.length,
    nodeIndex: createFieldIndex(nodeFields, nodeFieldNames),
    edgeIndex: createFieldIndex(edgeFields, edgeFieldNames)
  };
  return access;
}

function createFieldIndex(actualFields, requiredFields) {
  const fieldIndex = {};
  requiredFields.forEach(fieldName => {
    const index = actualFields.indexOf(fieldName);
    if (index === -1) {
      throw new Error(`Heap snapshot is missing field: ${fieldName}`);
    }
    fieldIndex[fieldName] = index;
  });
  return fieldIndex;
}

function createHeapSnapshotReport(snapshotPath, heapSnapshot, access, parsedOptions) {
  const typeBuckets = new Map();
  const detachedBuckets = new Map();
  const jqueryBuckets = new Map();
  const localhostBuckets = new Map();
  const extensionBuckets = new Map();
  const extensionContexts = new Map();
  const productWindows = [];
  const extensionWindows = [];
  const detachedCandidates = [];
  let detachedCount = 0;
  let detachedSelfSize = 0;
  let edgeCursor = 0;

  for (let nodeOffset = 0; nodeOffset < access.nodes.length; nodeOffset += access.nodeStep) {
    const node = readNode(access, nodeOffset);
    addBucket(typeBuckets, node.type, node.selfSize);
    classifyNodeName(node, {
      detachedBuckets,
      jqueryBuckets,
      localhostBuckets,
      extensionBuckets,
      extensionContexts
    });

    if (node.detachedness !== 0) {
      detachedCount += 1;
      detachedSelfSize += node.selfSize;
      addBucket(detachedBuckets, node.name, node.selfSize);
      detachedCandidates.push(node);
    }

    if (node.name.startsWith('Window [JSGlobalObject] /')) {
      const windowSummary = summarizeWindowEdges(access, node, edgeCursor);
      if (node.name.includes('chrome-extension://')) {
        extensionWindows.push(windowSummary);
      } else {
        productWindows.push(windowSummary);
      }
    }
    edgeCursor += node.edgeCount * access.edgeStep;
  }

  const retainerTargets = selectRetainerTargets(detachedCandidates, detachedBuckets, parsedOptions.retainerTargetCount);
  const retainerSamples = collectRetainerSamples(access, retainerTargets, parsedOptions.retainerDepth);
  const extensionSummary = [...extensionContexts.entries()]
    .map(([extensionId, value]) => ({
      extensionId,
      name: knownExtensionNames.get(extensionId) ?? 'Unknown extension',
      stringMentions: value.stringMentions,
      selfSizeKB: toKB(value.selfSize),
      topNames: topBuckets(value.names, parsedOptions.topCount)
    }))
    .sort((a, b) => b.stringMentions - a.stringMentions);

  return {
    generatedAt: new Date().toISOString(),
    snapshot: {
      path: snapshotPath,
      fileName: basename(snapshotPath),
      fileMB: toMB(statSync(snapshotPath).size),
      nodeCount: heapSnapshot.snapshot.node_count,
      edgeCount: heapSnapshot.snapshot.edge_count,
      traceFunctionCount: heapSnapshot.snapshot.trace_function_count ?? 0
    },
    totals: {
      typeTop: topBuckets(typeBuckets, parsedOptions.topCount),
      detached: {
        count: detachedCount,
        selfSizeKB: toKB(detachedSelfSize),
        topNames: topBuckets(detachedBuckets, parsedOptions.topCount)
      },
      jquery: {
        count: countBucketEntries(jqueryBuckets),
        selfSizeKB: sumBucketSelfSize(jqueryBuckets),
        topNames: topBuckets(jqueryBuckets, parsedOptions.topCount)
      },
      localhost: {
        count: countBucketEntries(localhostBuckets),
        selfSizeKB: sumBucketSelfSize(localhostBuckets),
        topNames: topBuckets(localhostBuckets, parsedOptions.topCount)
      },
      chromeExtension: {
        count: countBucketEntries(extensionBuckets),
        selfSizeKB: sumBucketSelfSize(extensionBuckets),
        topNames: topBuckets(extensionBuckets, parsedOptions.topCount)
      }
    },
    windows: {
      product: productWindows,
      extension: extensionWindows
    },
    extensions: extensionSummary,
    retainerSamples,
    classification: classifyReport(productWindows, extensionWindows, extensionSummary)
  };
}

function readNode(access, nodeOffset) {
  const typeIndex = access.nodes[nodeOffset + access.nodeIndex.type];
  const nameIndex = access.nodes[nodeOffset + access.nodeIndex.name];
  return {
    offset: nodeOffset,
    index: nodeOffset / access.nodeStep,
    id: access.nodes[nodeOffset + access.nodeIndex.id],
    type: access.nodeTypes[typeIndex],
    name: access.strings[nameIndex] ?? '',
    selfSize: access.nodes[nodeOffset + access.nodeIndex.self_size] ?? 0,
    edgeCount: access.nodes[nodeOffset + access.nodeIndex.edge_count] ?? 0,
    detachedness: access.nodes[nodeOffset + access.nodeIndex.detachedness] ?? 0
  };
}

function readEdge(access, edgeOffset) {
  const typeIndex = access.edges[edgeOffset + access.edgeIndex.type];
  const rawName = access.edges[edgeOffset + access.edgeIndex.name_or_index];
  return {
    type: access.edgeTypes[typeIndex],
    name: access.strings[rawName] ?? String(rawName),
    toNodeOffset: access.edges[edgeOffset + access.edgeIndex.to_node]
  };
}

function classifyNodeName(node, buckets) {
  if (node.name.includes('jquery')) {
    addBucket(buckets.jqueryBuckets, node.name, node.selfSize);
  }
  if (node.name.includes('localhost') || node.name.includes('127.0.0.1')) {
    addBucket(buckets.localhostBuckets, node.name, node.selfSize);
  }
  if (node.name.includes('chrome-extension://')) {
    addBucket(buckets.extensionBuckets, node.name, node.selfSize);
    extractExtensionIds(node.name).forEach(extensionId => {
      const existing = buckets.extensionContexts.get(extensionId) ?? {
        stringMentions: 0,
        selfSize: 0,
        names: new Map()
      };
      existing.stringMentions += 1;
      existing.selfSize += node.selfSize;
      addBucket(existing.names, node.name, node.selfSize);
      buckets.extensionContexts.set(extensionId, existing);
    });
  }
}

function extractExtensionIds(value) {
  const matches = new Set();
  const extensionPattern = /chrome-extension:\/\/([a-p]{32})/g;
  for (const match of value.matchAll(extensionPattern)) {
    matches.add(match[1]);
  }
  return [...matches];
}

function summarizeWindowEdges(access, node, edgeCursor) {
  const interestingGlobals = [];
  for (let index = 0; index < node.edgeCount; index += 1) {
    const edge = readEdge(access, edgeCursor + index * access.edgeStep);
    if (isInterestingWindowGlobal(edge.name)) {
      const target = readNode(access, edge.toNodeOffset);
      interestingGlobals.push({
        name: edge.name,
        targetType: target.type,
        targetName: truncateText(target.name, 160),
        targetSelfSizeKB: toKB(target.selfSize)
      });
    }
  }
  return {
    index: node.index,
    id: node.id,
    name: node.name,
    selfSizeKB: toKB(node.selfSize),
    edgeCount: node.edgeCount,
    hasJqueryGlobal: interestingGlobals.some(globalItem => globalItem.name === '$' || globalItem.name === 'jQuery'),
    hasVueDevtoolsGlobal: interestingGlobals.some(globalItem => globalItem.name.includes('__VUE_DEVTOOLS')),
    hasViteHmrGlobal: interestingGlobals.some(globalItem => globalItem.name === '__VUE_HMR_RUNTIME__'),
    interestingGlobals
  };
}

function isInterestingWindowGlobal(name) {
  return (
    name === '$' ||
    name === 'jQuery' ||
    name === '__VUE__' ||
    name === '__VUE_HMR_RUNTIME__' ||
    name.startsWith('__VUE_DEVTOOLS') ||
    name.startsWith('__VUE_I18N')
  );
}

function isSuspiciousDetachedName(name) {
  return /Hyn|cell|tooltip|popover|popper|button|input|SVG|el-date|el-scrollbar/.test(name);
}

function selectRetainerTargets(detachedCandidates, detachedBuckets, targetCount) {
  if (targetCount <= 0) {
    return [];
  }

  const selected = new Map();
  const addTarget = node => {
    if (selected.size < targetCount && !selected.has(node.offset)) {
      selected.set(node.offset, node);
    }
  };

  const topDetachedNames = [...detachedBuckets.entries()]
    .sort((left, right) => right[1].selfSize - left[1].selfSize || right[1].count - left[1].count)
    .slice(0, targetCount)
    .map(([name]) => name);

  topDetachedNames.forEach(name => {
    const candidate = detachedCandidates
      .filter(node => node.name === name)
      .sort((left, right) => right.selfSize - left.selfSize || right.edgeCount - left.edgeCount)[0];
    if (candidate) {
      addTarget(candidate);
    }
  });

  detachedCandidates
    .filter(node => isSuspiciousDetachedName(node.name))
    .sort((left, right) => right.selfSize - left.selfSize || right.edgeCount - left.edgeCount)
    .forEach(addTarget);

  return [...selected.values()];
}

function collectRetainerSamples(access, targetNodes, maxDepth) {
  if (targetNodes.length === 0 || maxDepth <= 0) {
    return [];
  }
  return targetNodes.map(targetNode => ({
    target: formatNode(targetNode),
    paths: collectRetainerPaths(access, targetNode, maxDepth)
  }));
}

function collectRetainerPaths(access, targetNode, maxDepth) {
  let paths = [[{ node: targetNode, edge: '' }]];
  const completed = [];
  for (let depth = 0; depth < maxDepth; depth += 1) {
    const wantedOffsets = new Set(paths.map(path => path[path.length - 1].node.offset));
    const incoming = findIncomingEdges(access, wantedOffsets, 4);
    const nextPaths = [];
    paths.forEach(path => {
      const lastNode = path[path.length - 1].node;
      const incomingEdges = incoming.get(lastNode.offset) ?? [];
      if (incomingEdges.length === 0) {
        completed.push(path);
        return;
      }
      incomingEdges.slice(0, 2).forEach(incomingEdge => {
        const nextPath = [...path, incomingEdge];
        nextPaths.push(nextPath);
        if (isLikelyRootRetainer(incomingEdge.node)) {
          completed.push(nextPath);
        }
      });
    });
    paths = nextPaths.slice(0, 6);
    if (paths.length === 0) {
      break;
    }
  }
  return [...completed, ...paths].slice(0, 3).map(path =>
    path.map(pathItem => ({
      via: pathItem.edge,
      node: formatNode(pathItem.node)
    }))
  );
}

function findIncomingEdges(access, wantedOffsets, parentsPerNode) {
  const incoming = new Map();
  let edgeCursor = 0;
  for (let nodeOffset = 0; nodeOffset < access.nodes.length; nodeOffset += access.nodeStep) {
    const parent = readNode(access, nodeOffset);
    for (let index = 0; index < parent.edgeCount; index += 1) {
      const edge = readEdge(access, edgeCursor + index * access.edgeStep);
      if (wantedOffsets.has(edge.toNodeOffset)) {
        const existing = incoming.get(edge.toNodeOffset) ?? [];
        if (existing.length < parentsPerNode) {
          existing.push({
            edge: `${edge.type}:${edge.name}`,
            node: parent
          });
          incoming.set(edge.toNodeOffset, existing);
        }
      }
    }
    edgeCursor += parent.edgeCount * access.edgeStep;
  }
  return incoming;
}

function isLikelyRootRetainer(node) {
  return node.type === 'synthetic' || node.name.includes('Window [JSGlobalObject]') || node.name.includes('NativeContext');
}

function classifyReport(productWindows, extensionWindows, extensionSummary) {
  const productHasJqueryGlobal = productWindows.some(windowItem => windowItem.hasJqueryGlobal);
  const extensionHasJqueryGlobal = extensionWindows.some(windowItem => windowItem.hasJqueryGlobal);
  const extensionNames = extensionSummary.map(item => item.name);
  const conclusions = [];
  if (!productHasJqueryGlobal && extensionHasJqueryGlobal) {
    conclusions.push('jQuery 由 Chrome 扩展窗口持有，产品窗口未暴露 $/jQuery 全局。');
  }
  if (extensionNames.length > 0) {
    conclusions.push(`快照包含 Chrome 扩展上下文：${extensionNames.join('、')}。`);
  }
  if (productWindows.some(windowItem => windowItem.hasVueDevtoolsGlobal || windowItem.hasViteHmrGlobal)) {
    conclusions.push('产品窗口包含 Vue DevTools 或 Vite/HMR 开发态全局对象，本快照不能直接作为生产内存结论。');
  }
  return {
    productHasJqueryGlobal,
    extensionHasJqueryGlobal,
    conclusions
  };
}

function addBucket(bucketMap, name, selfSize) {
  const current = bucketMap.get(name) ?? { count: 0, selfSize: 0 };
  current.count += 1;
  current.selfSize += selfSize;
  bucketMap.set(name, current);
}

function topBuckets(bucketMap, topCount) {
  return [...bucketMap.entries()]
    .map(([name, value]) => ({
      name: truncateText(name, 260),
      count: value.count,
      selfSizeKB: toKB(value.selfSize)
    }))
    .sort((left, right) => right.selfSizeKB - left.selfSizeKB || right.count - left.count)
    .slice(0, topCount);
}

function countBucketEntries(bucketMap) {
  return [...bucketMap.values()].reduce((total, value) => total + value.count, 0);
}

function sumBucketSelfSize(bucketMap) {
  return toKB([...bucketMap.values()].reduce((total, value) => total + value.selfSize, 0));
}

function formatNode(node) {
  return {
    index: node.index,
    id: node.id,
    type: node.type,
    name: truncateText(node.name, 220),
    selfSizeKB: toKB(node.selfSize),
    edgeCount: node.edgeCount,
    detachedness: node.detachedness
  };
}

function createMarkdownReport(report) {
  const lines = [
    `# Heap Snapshot Report`,
    '',
    `- Snapshot: \`${report.snapshot.path}\``,
    `- File: \`${report.snapshot.fileName}\`, ${report.snapshot.fileMB} MB`,
    `- Nodes / edges: ${report.snapshot.nodeCount.toLocaleString()} / ${report.snapshot.edgeCount.toLocaleString()}`,
    `- Detached: ${report.totals.detached.count.toLocaleString()} nodes, ${report.totals.detached.selfSizeKB} KB self size`,
    `- jQuery nodes: ${report.totals.jquery.count.toLocaleString()}, ${report.totals.jquery.selfSizeKB} KB self size`,
    ''
  ];
  if (report.classification.conclusions.length > 0) {
    lines.push('## Classification', '');
    report.classification.conclusions.forEach(item => lines.push(`- ${item}`));
    lines.push('');
  }
  lines.push('## Extensions', '');
  report.extensions.forEach(item => {
    lines.push(`- ${item.name} (${item.extensionId}): ${item.stringMentions} mentions, ${item.selfSizeKB} KB self size`);
  });
  lines.push('', '## Detached Top Names', '');
  report.totals.detached.topNames.slice(0, 12).forEach(item => {
    lines.push(`- ${item.name}: count ${item.count}, self ${item.selfSizeKB} KB`);
  });
  lines.push('', '## Product Windows', '');
  report.windows.product.forEach(item => {
    const flags = [
      item.hasJqueryGlobal ? 'jQuery' : '',
      item.hasVueDevtoolsGlobal ? 'VueDevTools' : '',
      item.hasViteHmrGlobal ? 'ViteHMR' : ''
    ].filter(Boolean);
    lines.push(`- ${item.name}: ${flags.length > 0 ? flags.join(', ') : 'no suspicious globals'}`);
  });
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function truncateText(value, maxLength) {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 1)}…`;
}

function toKB(value) {
  return Number((value / 1024).toFixed(2));
}

function toMB(value) {
  return Number((value / 1024 / 1024).toFixed(2));
}

function printHelp() {
  console.log(`Usage: node --max-old-space-size=6144 tools/heap-snapshot-report.mjs <snapshot> [options]

Options:
  --json <path>               Write full JSON report.
  --markdown <path>           Write compact Markdown report.
  --top <count>               Number of top rows per bucket.
  --retainer-depth <count>    Parent-retainer search depth for suspicious detached nodes.
  --retainer-targets <count>  Suspicious detached nodes to sample.
  --quiet                     Do not print JSON to stdout.
  --help                      Show this help.
`);
}
