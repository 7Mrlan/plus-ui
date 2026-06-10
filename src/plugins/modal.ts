import type { LoadingInstance, MessageBoxData } from 'element-plus';

let loadingInstance: LoadingInstance | undefined;
export default {
  // 显示信息提示。
  msg(content: any) {
    ElMessage.info(content);
  },
  // 显示错误提示。
  msgError(content: any) {
    ElMessage.error(content);
  },
  // 显示成功提示。
  msgSuccess(content: any) {
    ElMessage.success(content);
  },
  // 显示警告提示。
  msgWarning(content: any) {
    ElMessage.warning(content);
  },
  // 打开信息弹窗。
  alert(content: any) {
    ElMessageBox.alert(content, '系统提示');
  },
  // 打开错误弹窗。
  alertError(content: any) {
    ElMessageBox.alert(content, '系统提示', { type: 'error' });
  },
  // 打开成功弹窗。
  alertSuccess(content: any) {
    ElMessageBox.alert(content, '系统提示', { type: 'success' });
  },
  // 打开警告弹窗。
  alertWarning(content: any) {
    ElMessageBox.alert(content, '系统提示', { type: 'warning' });
  },
  // 显示信息通知。
  notify(content: any) {
    ElNotification.info(content);
  },
  // 显示错误通知。
  notifyError(content: any) {
    ElNotification.error(content);
  },
  // 显示成功通知。
  notifySuccess(content: any) {
    ElNotification.success(content);
  },
  // 显示警告通知。
  notifyWarning(content: any) {
    ElNotification.warning(content);
  },
  // 打开确认弹窗，并返回 Element Plus 的结果。
  confirm(content: any): Promise<MessageBoxData> {
    return ElMessageBox.confirm(content, '系统提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
  },
  // 打开用于输入文本的提示弹窗。
  prompt(content: any) {
    return ElMessageBox.prompt(content, '系统提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
  },
  // 打开全局 loading 遮罩。
  loading(content: string) {
    loadingInstance = ElLoading.service({
      lock: true,
      text: content,
      background: 'var(--app-overlay-mask)'
    });
  },
  // 关闭全局 loading 遮罩。
  closeLoading() {
    loadingInstance?.close();
  }
};
