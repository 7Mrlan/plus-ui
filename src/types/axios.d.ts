declare module 'axios' {
  /** 项目请求拦截器会合并到 axios 响应对象上的 RuoYi 响应字段。 */
  interface AxiosResponse<T = any> {
    /** 业务响应码，通常与后端 `R.code` 或兼容响应中的 code 对齐。 */
    code: number;
    /** 后端返回的提示消息，用于请求层统一错误提示。 */
    msg: string;
    /** 分页列表数据行，非分页接口可能不会使用该字段。 */
    rows: T;
    /** 分页总数，配合 rows 在表格分页组件中使用。 */
    total: number;
  }
}
