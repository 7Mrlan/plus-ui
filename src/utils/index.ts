import { parseTime } from '@/utils/platform';
import { t as translate } from '@/utils/i18n';

/**
 * 将表格中的时间值格式化为 `yyyy-MM-dd HH:mm:ss`。
 */
export const formatDate = (cellValue: string) => {
  if (cellValue == null || cellValue == '') return '';
  const date = new Date(cellValue);
  const year = date.getFullYear();
  const month = date.getMonth() + 1 < 10 ? '0' + (date.getMonth() + 1) : date.getMonth() + 1;
  const day = date.getDate() < 10 ? '0' + date.getDate() : date.getDate();
  const hours = date.getHours() < 10 ? '0' + date.getHours() : date.getHours();
  const minutes = date.getMinutes() < 10 ? '0' + date.getMinutes() : date.getMinutes();
  const seconds = date.getSeconds() < 10 ? '0' + date.getSeconds() : date.getSeconds();
  return year + '-' + month + '-' + day + ' ' + hours + ':' + minutes + ':' + seconds;
};

/**
 * 将时间戳格式化为相对时间；超过两天时按指定格式或当前语言短日期时间展示。
 */
export const formatTime = (time: string, option: string) => {
  let t: number;
  if (('' + time).length === 10) {
    t = parseInt(time) * 1000;
  } else {
    t = +time;
  }
  const d: any = new Date(t);
  const now = Date.now();

  const diff = (now - d) / 1000;

  if (diff < 30) {
    return translate('time.justNow');
  } else if (diff < 3600) {
    // less 1 hour
    return translate('time.minutesAgo', { count: Math.ceil(diff / 60) });
  } else if (diff < 3600 * 24) {
    return translate('time.hoursAgo', { count: Math.ceil(diff / 3600) });
  } else if (diff < 3600 * 24 * 2) {
    return translate('time.oneDayAgo');
  }
  if (option) {
    return parseTime(t, option);
  } else {
    return translate('time.shortDateTime', {
      month: d.getMonth() + 1,
      day: d.getDate(),
      hour: d.getHours(),
      minute: d.getMinutes()
    });
  }
};

/**
 * 从 URL 中解析 query 参数对象，未传 URL 时读取当前页面地址。
 */
export const getQueryObject = (url: string) => {
  url = url == null ? window.location.href : url;
  const search = url.substring(url.lastIndexOf('?') + 1);
  const obj: { [key: string]: string } = {};
  const reg = /([^?&=]+)=([^?&=]*)/g;
  search.replace(reg, (rs, $1, $2) => {
    const name = decodeURIComponent($1);
    let val = decodeURIComponent($2);
    val = String(val);
    obj[name] = val;
    return rs;
  });
  return obj;
};

/**
 * 计算字符串按 UTF-8 编码后的字节长度，用于输入长度校验。
 */
export const byteLength = (str: string) => {
  // returns the byte length of an utf8 string
  let s = str.length;
  for (let i = str.length - 1; i >= 0; i--) {
    const code = str.charCodeAt(i);
    if (code > 0x7f && code <= 0x7ff) s++;
    else if (code > 0x7ff && code <= 0xffff) s += 2;
    if (code >= 0xdc00 && code <= 0xdfff) i--;
  }
  return s;
};

/**
 * 过滤数组中的假值项，常用于序列化 query 前移除空片段。
 */
export const cleanArray = (actual: Array<any>) => {
  const newArray: any[] = [];
  for (let i = 0; i < actual.length; i++) {
    if (actual[i]) {
      newArray.push(actual[i]);
    }
  }
  return newArray;
};

/**
 * 将普通对象序列化为 URL query 字符串，`undefined` 字段会被跳过。
 */
export const param = (json: any) => {
  if (!json) return '';
  return cleanArray(
    Object.keys(json).map(key => {
      if (json[key] === undefined) return '';
      return encodeURIComponent(key) + '=' + encodeURIComponent(json[key]);
    })
  ).join('&');
};

/**
 * 将 URL 中的 query 字符串解析为对象，保留解码后的字符串值。
 */
export const param2Obj = (url: string) => {
  const search = decodeURIComponent(url.split('?')[1]).replace(/\+/g, ' ');
  if (!search) {
    return {};
  }
  const obj: any = {};
  const searchArr = search.split('&');
  searchArr.forEach(v => {
    const index = v.indexOf('=');
    if (index !== -1) {
      const name = v.substring(0, index);
      const val = v.substring(index + 1, v.length);
      obj[name] = val;
    }
  });
  return obj;
};

/**
 * 将 HTML 片段转为纯文本，依赖浏览器 DOM 解析实体和标签。
 */
export const html2Text = (val: string) => {
  const div = document.createElement('div');
  div.innerHTML = val;
  return div.textContent || div.innerText;
};

/**
 * 递归合并对象；数组源会复制为新数组，后一个对象字段覆盖前一个对象字段。
 */
export const objectMerge = (target: any, source: any | any[]) => {
  if (typeof target !== 'object') {
    target = {};
  }
  if (Array.isArray(source)) {
    return source.slice();
  }
  Object.keys(source).forEach(property => {
    const sourceProperty = source[property];
    if (typeof sourceProperty === 'object') {
      target[property] = objectMerge(target[property], sourceProperty);
    } else {
      target[property] = sourceProperty;
    }
  });
  return target;
};

/**
 * 返回列表快捷时间范围端点；`start` 为 90 天前，否则为今天零点。
 */
export const getTime = (type: string) => {
  if (type === 'start') {
    return new Date().getTime() - 3600 * 1000 * 24 * 90;
  } else {
    return new Date(new Date().toDateString());
  }
};

/**
 * 创建防抖函数；`immediate` 为 true 时首触发立即执行，后续触发延迟到静默期后。
 */
export function debounce(func: (...args: any[]) => any, wait: number, immediate: boolean) {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: any[] | null = null;
  let lastContext: any = null;
  let timestamp = 0;
  let result: any;

  function later() {
    const last = Date.now() - timestamp;

    if (last < wait && last > 0) {
      // 等待窗口内又发生触发时只顺延剩余时间，保证最后一次输入仍能执行。
      timeout = setTimeout(later, wait - last);
    } else {
      timeout = null;
      if (!immediate) {
        result = func.apply(lastContext, lastArgs!);
        if (!timeout) lastContext = lastArgs = null;
      }
    }
  }

  return function (this: any, ...args: any[]) {
    lastContext = this;
    lastArgs = args;
    timestamp = Date.now();
    const callNow = immediate && !timeout;
    // immediate 模式也要保留 timeout 作为静默期标记，避免连续触发变成连续立即执行。
    if (!timeout) timeout = setTimeout(later, wait);
    if (callNow) {
      result = func.apply(lastContext, lastArgs);
      lastContext = lastArgs = null;
    }
    return result;
  };
}

/**
 * 简单深拷贝普通对象或数组；不处理循环引用、Date、Map 等复杂对象。
 */
export const deepClone = (source: any) => {
  if (!source && typeof source !== 'object') {
    throw new Error('error arguments', 'deepClone' as any);
  }
  const targetObj: any = source.constructor === Array ? [] : {};
  Object.keys(source).forEach(keys => {
    if (source[keys] && typeof source[keys] === 'object') {
      targetObj[keys] = deepClone(source[keys]);
    } else {
      targetObj[keys] = source[keys];
    }
  });
  return targetObj;
};

/**
 * 对数组去重，保持 Set 的插入顺序语义。
 */
export const uniqueArr = (arr: any) => {
  return Array.from(new Set(arr));
};

/**
 * 生成基于时间戳和随机数的短字符串，适合作为前端临时 key。
 */
export const createUniqueString = (): string => {
  const timestamp = +new Date() + '';
  const num = (1 + Math.random()) * 65536;
  const randomNum = parseInt(num + '');
  return (+(randomNum + timestamp)).toString(32);
};

/**
 * 判断 DOM 元素的 className 中是否包含指定 class。
 */
export const hasClass = (ele: HTMLElement, cls: string): boolean => {
  return !!ele.className.match(new RegExp('(\\s|^)' + cls + '(\\s|$)'));
};

/**
 * 向 DOM 元素追加 class，已存在时不重复添加。
 */
export const addClass = (ele: HTMLElement, cls: string) => {
  if (!hasClass(ele, cls)) ele.className += ' ' + cls;
};

/**
 * 从 DOM 元素 className 中移除指定 class。
 */
export const removeClass = (ele: HTMLElement, cls: string) => {
  if (hasClass(ele, cls)) {
    const reg = new RegExp('(\\s|^)' + cls + '(\\s|$)');
    ele.className = ele.className.replace(reg, ' ');
  }
};

/**
 * 判断路径是否为外部地址，支持 http、https、mailto 和 tel。
 */
export const isExternal = (path: string) => {
  return /^(https?:|http?:|mailto:|tel:)/.test(path);
};
