/**
 * 通过创建临时对象 URL 并触发浏览器下载来保存 Blob。
 */
export function saveBlob(blob: Blob, fileName: string) {
  const downloadLink = document.createElement('a');
  const objectUrl = URL.createObjectURL(blob);

  // 临时 a 不插入 DOM 也能触发下载，避免下载动作留下可见节点或事件监听。
  downloadLink.href = objectUrl;
  downloadLink.download = fileName;
  downloadLink.rel = 'noopener';
  downloadLink.click();

  setTimeout(() => {
    // 部分浏览器会在 click 后异步读取对象 URL，延迟释放可以避免大文件下载被过早 revoke。
    URL.revokeObjectURL(objectUrl);
  }, 40_000);
}
