import type { SelectInstance, SelectV2Instance } from 'element-plus';
import { nextTick, onBeforeUnmount, onMounted, onUpdated } from 'vue';

/** HYN Dialog 开始离场时通知后代 Popper 立即关闭的 DOM 事件名称。 */
const HYN_DIALOG_POPPER_CLOSE_EVENT = 'hyn-dialog-popper-close';

/** 返回 Popper 触发器真实 DOM 的函数，用于定位它所属的 Element Plus Dialog。 */
export type HynDialogPopperReferenceResolver = () => HTMLElement | undefined;

/**
 * 在 HYN Dialog 的 close 生命周期中关闭当前 Popper。
 *
 * @remarks
 * Popper 保持 teleport 到 body 以获得不受 Dialog 边界裁切的定位空间；监听器只挂载到触发器所属的 .el-dialog，因此嵌套 Dialog 和页面独立控件不会互相影响。
 */
export function useHynDialogPopperClose(
  resolveReferenceElement: HynDialogPopperReferenceResolver,
  closePopper: () => void
): void {
  let registeredDialogElement: HTMLElement | undefined;

  /** 触发器首次挂载或条件分支切换后更新所属 Dialog 监听器。 */
  function refreshDialogListener(): void {
    const nextDialogElement = resolveReferenceElement()?.closest<HTMLElement>('.el-dialog');
    if (nextDialogElement === registeredDialogElement) {
      return;
    }
    registeredDialogElement?.removeEventListener(HYN_DIALOG_POPPER_CLOSE_EVENT, closePopper);
    registeredDialogElement = nextDialogElement;
    registeredDialogElement?.addEventListener(HYN_DIALOG_POPPER_CLOSE_EVENT, closePopper);
  }

  /** 立即注册并在 reference slot 完成挂载后再次确认所属 Dialog。 */
  function scheduleDialogListenerRefresh(): void {
    refreshDialogListener();
    void nextTick(refreshDialogListener);
  }

  onMounted(scheduleDialogListenerRefresh);
  onUpdated(scheduleDialogListenerRefresh);

  onBeforeUnmount(() => {
    registeredDialogElement?.removeEventListener(HYN_DIALOG_POPPER_CLOSE_EVENT, closePopper);
  });
}

/**
 * 关闭指定 HYN Dialog 内已注册的 Popper。
 *
 * @remarks
 * Element Plus 在 Dialog 的 before-leave 阶段触发 close；此时 Dialog 与其业务内容仍在 DOM 中，可在不裁切 Popper 的前提下先同步收起下拉状态。
 */
export function dispatchHynDialogPopperClose(dialogContentElement: HTMLElement | undefined): void {
  const dialogElement = dialogContentElement?.closest<HTMLElement>('.el-dialog');
  dialogElement?.dispatchEvent(new Event(HYN_DIALOG_POPPER_CLOSE_EVENT));
}

/** 关闭 Element Plus Select 或 Select V2 的展开面板，不触发表单 blur 校验。 */
export function closeHynSelectDropdown(instance: SelectInstance | SelectV2Instance | undefined): void {
  if (instance?.expanded) {
    instance.toggleMenu();
  }
}
