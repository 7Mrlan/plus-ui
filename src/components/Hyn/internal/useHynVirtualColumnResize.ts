import { ref, type Ref } from 'vue';

const resizeHandleWidth = 8;
const minimumResizeHandleCellWidth = 12;

/** 虚拟表格列宽拖拽事件所需的列级信息。 */
export interface HynVirtualColumnResizePayload {
  /** 列唯一标识，用于写入组件内部的宽度覆盖值。 */
  columnKey: string;
  /** 由列配置、表头文本和操作按钮共同推导出的最小允许宽度。 */
  minimumWidth: number;
  /** 最后一列不提供右侧拖拽边界，行为与 Element Plus 标准表格保持一致。 */
  isLastColumn: boolean;
}

/** 虚拟表格列宽拖拽组合式函数对外提供的状态和事件处理器。 */
export interface HynVirtualColumnResize {
  /** 本次组件生命周期内由用户拖拽形成的列宽覆盖值。 */
  columnWidthOverrides: Ref<Record<string, number>>;
  /** 根据表头右侧 8px 命中区更新鼠标样式。 */
  handleHeaderPointerMove: (event: PointerEvent, payload: HynVirtualColumnResizePayload) => void;
  /** 在有效命中区按下主键后开始跟踪列宽变化。 */
  handleHeaderPointerDown: (event: PointerEvent, payload: HynVirtualColumnResizePayload) => void;
  /** 离开表头单元格时清理非拖拽状态下的列宽调整光标。 */
  handleHeaderPointerLeave: () => void;
  /** 组件失活或卸载时清理文档级 pointer 监听和临时交互样式。 */
  disposeColumnResize: () => void;
}

/** 正在拖拽的列宽起始状态。 */
interface HynActiveColumnResize {
  /** 正在调整的列唯一标识。 */
  columnKey: string;
  /** 指针按下时的水平坐标。 */
  startClientX: number;
  /** 指针按下时表头单元格的实际渲染宽度。 */
  startWidth: number;
  /** 本次拖拽不可低于的最小列宽。 */
  minimumWidth: number;
}

/** 拖拽期间暂存的 document body 内联样式，结束后必须完整恢复。 */
interface HynDocumentInteractionStyle {
  /** 拖拽开始前的鼠标样式。 */
  cursor: string;
  /** 拖拽开始前的文本选择样式。 */
  userSelect: string;
}

/**
 * 为 HYN 虚拟平铺表和虚拟树表提供一致的列宽拖拽行为。
 *
 * 宽度仅保存在组件内部，绝不修改调用方传入的 columns；页面离开后由组件生命周期自然释放。
 */
export function useHynVirtualColumnResize(): HynVirtualColumnResize {
  const columnWidthOverrides = ref<Record<string, number>>({});
  let activeResize: HynActiveColumnResize | null = null;
  let documentInteractionStyle: HynDocumentInteractionStyle | null = null;

  /** 读取 PointerEvent 对应的表头单元格，非 HTMLElement 事件目标不参与拖拽。 */
  function resolveHeaderCell(event: PointerEvent): HTMLElement | null {
    return event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  }

  /** 判断指针是否处于当前表头单元格右侧的列宽拖拽命中区。 */
  function isResizeHandleActive(event: PointerEvent, payload: HynVirtualColumnResizePayload): boolean {
    if (payload.isLastColumn) {
      return false;
    }
    const headerCell = resolveHeaderCell(event);
    if (!headerCell) {
      return false;
    }
    const bounds = headerCell.getBoundingClientRect();
    return bounds.width > minimumResizeHandleCellWidth && bounds.right - event.clientX <= resizeHandleWidth;
  }

  /** 写入 document body 拖拽期间的交互样式，并保留现有内联样式以便准确恢复。 */
  function applyDocumentResizeInteraction(): void {
    if (typeof document === 'undefined' || documentInteractionStyle) {
      return;
    }
    documentInteractionStyle = {
      cursor: document.body.style.cursor === 'col-resize' ? '' : document.body.style.cursor,
      userSelect: document.body.style.userSelect
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  /** 恢复拖拽前的 document body 交互样式，避免影响后续页面和浮层。 */
  function restoreDocumentResizeInteraction(): void {
    if (typeof document === 'undefined' || !documentInteractionStyle) {
      return;
    }
    document.body.style.cursor = documentInteractionStyle.cursor;
    document.body.style.userSelect = documentInteractionStyle.userSelect;
    documentInteractionStyle = null;
  }

  /** 移除本次拖拽注册的全局 pointer 监听，避免缓存页残留处理器。 */
  function removeDocumentResizeListeners(): void {
    if (typeof document === 'undefined') {
      return;
    }
    document.removeEventListener('pointermove', handleDocumentPointerMove);
    document.removeEventListener('pointerup', finishColumnResize);
    document.removeEventListener('pointercancel', finishColumnResize);
  }

  /** 完成或取消当前列宽拖拽，并恢复页面级临时交互状态。 */
  function finishColumnResize(): void {
    activeResize = null;
    removeDocumentResizeListeners();
    restoreDocumentResizeInteraction();
  }

  /** 按照拖拽增量生成新宽度，最小宽度由调用方的真实列协议约束。 */
  function handleDocumentPointerMove(event: PointerEvent): void {
    if (!activeResize) {
      return;
    }
    const nextWidth = Math.max(
      activeResize.minimumWidth,
      Math.round(activeResize.startWidth + event.clientX - activeResize.startClientX)
    );
    columnWidthOverrides.value = {
      ...columnWidthOverrides.value,
      [activeResize.columnKey]: nextWidth
    };
  }

  /** 根据表头右边缘命中状态显示或隐藏列宽调整光标。 */
  function handleHeaderPointerMove(event: PointerEvent, payload: HynVirtualColumnResizePayload): void {
    if (activeResize || typeof document === 'undefined') {
      return;
    }
    document.body.style.cursor = isResizeHandleActive(event, payload) ? 'col-resize' : '';
  }

  /** 在有效表头右边缘按下鼠标主键后，开始捕获文档级 pointer 移动事件。 */
  function handleHeaderPointerDown(event: PointerEvent, payload: HynVirtualColumnResizePayload): void {
    if (event.button !== 0 || !isResizeHandleActive(event, payload)) {
      return;
    }
    const headerCell = resolveHeaderCell(event);
    if (!headerCell || typeof document === 'undefined') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    activeResize = {
      columnKey: payload.columnKey,
      startClientX: event.clientX,
      startWidth: Math.max(payload.minimumWidth, Math.round(headerCell.getBoundingClientRect().width)),
      minimumWidth: payload.minimumWidth
    };
    applyDocumentResizeInteraction();
    document.addEventListener('pointermove', handleDocumentPointerMove);
    document.addEventListener('pointerup', finishColumnResize);
    document.addEventListener('pointercancel', finishColumnResize);
  }

  /** 仅在未进入拖拽流程时重置表头边缘带来的列宽调整光标。 */
  function handleHeaderPointerLeave(): void {
    if (!activeResize && typeof document !== 'undefined') {
      document.body.style.cursor = '';
    }
  }

  /** 页面失活或组件卸载时强制终止拖拽，防止 document 监听跨页面泄漏。 */
  function disposeColumnResize(): void {
    finishColumnResize();
  }

  return {
    columnWidthOverrides,
    handleHeaderPointerMove,
    handleHeaderPointerDown,
    handleHeaderPointerLeave,
    disposeColumnResize
  };
}
