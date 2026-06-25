/** 请求层通用错误码文案，未匹配状态码时使用 default 兜底提示。 */
export const errorCode: any = {
  '401': '认证失败，无法访问系统资源',
  '403': '当前操作没有权限',
  '404': '访问资源不存在',
  default: '系统未知错误，请反馈给管理员'
};
export default errorCode;
