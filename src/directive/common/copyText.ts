/**
 * v-copyText 复制文本内容
 * Copyright (c) 2022 YZL
 */
import type { Directive, DirectiveBinding } from 'vue';

type CopyTextCallback = (value: string) => void;
type CopyTextDirectiveValue = string | CopyTextCallback;

/** 复制指令挂在真实 DOM 元素上的运行时状态，用于跨 `v-copyText` 和 `v-copyText:callback` 两个绑定共享同一个 click handler。 */
interface CopyTextElement extends HTMLElement {
  $copyValue?: string;
  $copyCallback?: CopyTextCallback;
  $destroyCopy?: () => void;
}

const copyTextDirective: Directive<CopyTextElement, CopyTextDirectiveValue> = {
  beforeMount(el, binding) {
    applyCopyTextBinding(el, binding);
  },
  updated(el, binding) {
    applyCopyTextBinding(el, binding);
  },
  unmounted(el) {
    // 指令可能出现在缓存页或代码预览页中；卸载时必须移除闭包，避免按钮 DOM 被 click handler 间接保留。
    el.$destroyCopy?.();
    delete el.$copyValue;
    delete el.$copyCallback;
    delete el.$destroyCopy;
  }
};

export default copyTextDirective;

/**
 * 使用隐藏 textarea 复制文本，并在复制后恢复原 selection/focus。
 *
 * @remarks
 * 这里保留 `execCommand('copy')` 是为了兼容仍依赖同步复制手势的浏览器环境；失败时返回 false，由指令调用方决定是否提示。
 */
function applyCopyTextBinding(el: CopyTextElement, binding: DirectiveBinding<CopyTextDirectiveValue>): void {
  if (binding.arg === 'callback') {
    el.$copyCallback = resolveCopyCallback(binding.value);
    return;
  }
  el.$copyValue = String(binding.value ?? '');
  if (el.$destroyCopy) {
    return;
  }
  const handler = (): void => {
    copyTextToClipboard(el.$copyValue ?? '', document.body);
    el.$copyCallback?.(el.$copyValue ?? '');
  };
  el.addEventListener('click', handler);
  el.$destroyCopy = () => el.removeEventListener('click', handler);
}

/**
 * 解析回调参数，避免非函数值被保存到元素状态后，等用户点击时才暴露更难定位的运行时错误。
 */
function resolveCopyCallback(value: CopyTextDirectiveValue): CopyTextCallback | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  // callback 分支是业务扩展点，错误必须在指令更新阶段暴露，避免 click handler 保留无效引用。
  if (typeof value !== 'function') {
    throw new Error('v-copyText:callback expects a function value');
  }
  return value;
}

/**
 * 使用临时 textarea 执行同步复制，并在复制后恢复原选区和焦点。
 *
 * @remarks
 * 该函数只创建短生命周期 DOM，调用结束必须移除 textarea；真正跨生命周期的 listener 清理由指令的 `unmounted` 钩子负责。
 */
function copyTextToClipboard(input: string, target: HTMLElement): boolean {
  const element = document.createElement('textarea');
  const previouslyFocusedElement = document.activeElement as HTMLInputElement;
  element.value = input;
  // readonly + 12pt 字号是 iOS 复制场景的兼容组合，避免临时 textarea 拉起键盘或触发页面缩放。
  element.setAttribute('readonly', '');

  element.style.contain = 'strict';
  element.style.position = 'absolute';
  element.style.left = '-9999px';
  element.style.fontSize = '12pt';

  const selection = document.getSelection();
  let originalRange: Range | false = false;
  if (selection) {
    originalRange = selection?.rangeCount > 0 && selection.getRangeAt(0);
  }
  target.append(element);
  element.select();

  // iOS 对 select() 的选区同步不稳定，显式设置范围能保证复制完整文本。
  element.selectionStart = 0;
  element.selectionEnd = input.length;

  let isSuccess = false;
  try {
    isSuccess = document.execCommand('copy');
  } catch (err) {
    console.error(err);
  }
  element.remove();

  if (originalRange) {
    selection?.removeAllRanges();
    selection?.addRange(originalRange);
  }

  // 临时 textarea 会抢焦点，复制结束后恢复原焦点，避免打断代码预览等输入场景。
  if (previouslyFocusedElement) {
    previouslyFocusedElement.focus();
  }
  return isSuccess;
}
