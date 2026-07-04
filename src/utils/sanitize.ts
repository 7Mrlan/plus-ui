/** 富文本展示允许保留的结构标签白名单，默认排除任何可执行脚本或表单交互能力。 */
const DEFAULT_ALLOWED_TAGS = new Set([
  'a',
  'article',
  'b',
  'blockquote',
  'br',
  'caption',
  'code',
  'col',
  'colgroup',
  'del',
  'div',
  'em',
  'figcaption',
  'figure',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'i',
  'img',
  'li',
  'ol',
  'p',
  'pre',
  's',
  'section',
  'span',
  'strong',
  'sub',
  'sup',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'u',
  'ul',
  'video',
  'source'
]);

/** 需要额外校验协议的 URL 属性，防止 javascript: 等危险地址进入渲染结果。 */
const URI_ATTRS = new Set(['href', 'src']);
/** 所有安全标签都允许的展示属性，事件属性和数据属性不放入全局白名单。 */
const GLOBAL_ALLOWED_ATTRS = new Set(['class', 'title', 'alt', 'style']);
/** 按标签收窄的属性白名单，避免表格、媒体和链接能力互相串用。 */
const TAG_ALLOWED_ATTRS: Record<string, Set<string>> = {
  a: new Set(['href', 'target', 'rel']),
  img: new Set(['src', 'alt', 'title']),
  video: new Set(['src', 'poster', 'controls', 'autoplay', 'muted', 'loop']),
  source: new Set(['src', 'type']),
  td: new Set(['colspan', 'rowspan']),
  th: new Set(['colspan', 'rowspan']),
  col: new Set(['span']),
  colgroup: new Set(['span'])
};

/** 一旦出现就整体移除的高风险标签，不能展开其子节点以免保留可执行或可交互内容。 */
const DANGEROUS_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'link',
  'meta',
  'base',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'svg',
  'math'
]);
const SAFE_URL_PATTERN = /^(https?:|mailto:|tel:|\/|#|data:image\/(?:png|jpeg|jpg|gif|webp);base64,)/i;
/** 行内样式白名单只保留排版属性，不允许定位、动画、背景 URL 或行为类样式。 */
const ALLOWED_STYLE_PROPS = new Set([
  'background-color',
  'color',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'height',
  'line-height',
  'list-style-type',
  'margin-left',
  'max-width',
  'min-width',
  'padding-left',
  'text-align',
  'text-decoration',
  'text-indent',
  'vertical-align',
  'white-space',
  'width'
]);
const UNSAFE_STYLE_VALUE_PATTERN = /(?:expression\s*\(|url\s*\(|javascript:|vbscript:|data:|@import|behavior:)/i;

/**
 * 仅保留适合富文本渲染的安全 URL 值。
 */
const sanitizeUrl = (value: string) => {
  const normalized = value.trim();
  if (!normalized) {
    return '';
  }
  return SAFE_URL_PATTERN.test(normalized) ? normalized : '';
};

/**
 * 将行内样式声明过滤到较小的安全白名单。
 */
const sanitizeStyle = (value: string) => {
  // 按声明逐条过滤，非法项丢弃但不影响同一 style 中其他安全声明展示。
  const declarations = value
    .split(';')
    .map(item => item.trim())
    .filter(Boolean);

  const safeDeclarations = declarations.flatMap(declaration => {
    const separatorIndex = declaration.indexOf(':');
    if (separatorIndex <= 0) {
      return [];
    }

    const property = declaration.slice(0, separatorIndex).trim().toLowerCase();
    const propertyValue = declaration.slice(separatorIndex + 1).trim();

    if (!ALLOWED_STYLE_PROPS.has(property) || !propertyValue || UNSAFE_STYLE_VALUE_PATTERN.test(propertyValue)) {
      return [];
    }

    return [`${property}: ${propertyValue}`];
  });

  return safeDeclarations.join('; ');
};

/**
 * 判断当前标签是否允许指定属性。
 */
const shouldKeepAttr = (tagName: string, attrName: string) => {
  if (attrName.startsWith('on')) {
    return false;
  }
  if (GLOBAL_ALLOWED_ATTRS.has(attrName)) {
    return true;
  }
  return TAG_ALLOWED_ATTRS[tagName]?.has(attrName) ?? false;
};

/**
 * 就地清理单个 DOM 元素，并展开未知但安全的内容标签。
 */
const sanitizeElement = (element: Element) => {
  const tagName = element.tagName.toLowerCase();

  if (DANGEROUS_TAGS.has(tagName)) {
    // 高风险标签连同子内容一起删除，避免脚本、表单或 SVG 内部节点被展开后继续生效。
    element.remove();
    return;
  }

  if (!DEFAULT_ALLOWED_TAGS.has(tagName)) {
    const parent = element.parentNode;
    if (!parent) {
      element.remove();
      return;
    }
    while (element.firstChild) {
      // 未知但非危险标签只剥壳保留文本/安全子节点，减少富文本展示内容被误删。
      parent.insertBefore(element.firstChild, element);
    }
    parent.removeChild(element);
    return;
  }

  Array.from(element.attributes).forEach(attr => {
    const attrName = attr.name.toLowerCase();
    if (!shouldKeepAttr(tagName, attrName)) {
      element.removeAttribute(attr.name);
      return;
    }

    if (attrName === 'style') {
      const sanitizedStyle = sanitizeStyle(attr.value);
      if (!sanitizedStyle) {
        element.removeAttribute(attr.name);
        return;
      }
      element.setAttribute(attr.name, sanitizedStyle);
      return;
    }

    if (URI_ATTRS.has(attrName)) {
      const sanitized = sanitizeUrl(attr.value);
      if (!sanitized) {
        element.removeAttribute(attr.name);
        return;
      }
      element.setAttribute(attr.name, sanitized);
    }
  });

  if (tagName === 'a' && element.hasAttribute('target')) {
    element.setAttribute('rel', 'noopener noreferrer');
  }
};

/**
 * 清理富文本 HTML，只保留白名单标签、属性和安全 URL。
 *
 * @remarks
 * 该函数用于前端展示防护，不替代后端存储和权限侧的内容安全校验。
 */
export function sanitizeHtml(html?: string) {
  if (!html) {
    return '';
  }

  const template = document.createElement('template');
  template.innerHTML = html;
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_ELEMENT);
  const elements: Element[] = [];

  while (walker.nextNode()) {
    // 先收集再清理，避免遍历过程中移动/删除节点导致 TreeWalker 跳过兄弟节点。
    elements.push(walker.currentNode as Element);
  }

  elements.forEach(sanitizeElement);
  return template.innerHTML;
}
