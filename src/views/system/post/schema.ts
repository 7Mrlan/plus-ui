import type { PostVO } from '@/api/system/post/types';
import type { HynCrudSchema } from '@/components/Hyn/types';

/**
 * 岗位管理页面 schema。
 *
 * @remarks
 * 标准增删改查全部由 HynCrudPage 接管，页面本身只描述资源、列、搜索项和表单字段。
 * 文件放在业务页面目录下，由 `src/crud/registry.ts` 自动扫描，不需要改公共注册表。
 */
const systemPostSchema: HynCrudSchema<PostVO> = {
  // 页面编码，与菜单 query 里的 pageCode 对应
  code: 'system_post',
  // 页面标题的 i18n key
  title: 'app.systemPost.listTitle',
  // 后端资源路径，通用接口按它拼出六个端点
  resource: 'system/post',
  // 行主键字段
  rowKey: 'postId',
  // 开启多选，批量删除依赖它
  selection: true,
  // 每页条数
  pageSize: 10,
  // 行内操作：编辑、删除，以及复用列配置生成的查看
  rowActions: [{ key: 'edit' }, { key: 'delete' }, { key: 'detail' }],
  // 搜索区字段
  search: [
    {
      prop: 'postCode',
      label: 'app.systemPost.field.postCode',
      placeholder: 'app.systemPost.placeholder.postCode'
    },
    {
      prop: 'postName',
      label: 'app.systemPost.field.postName',
      placeholder: 'app.systemPost.placeholder.postName'
    },
    {
      prop: 'status',
      label: 'app.systemPost.field.status',
      type: 'select',
      dict: 'sys_normal_disable'
    }
  ],
  // 表格列
  columns: [
    { prop: 'postId', label: 'app.systemPost.field.postId', width: 110 },
    { prop: 'postCode', label: 'app.systemPost.field.postCode', minWidth: 150 },
    { prop: 'postName', label: 'app.systemPost.field.postName', minWidth: 150 },
    { prop: 'postSort', label: 'app.systemPost.field.postSortOrder', width: 110 },
    { prop: 'status', label: 'app.systemPost.field.status', width: 100, dict: 'sys_normal_disable' },
    { prop: 'createTime', label: 'app.systemPost.field.createTime', type: 'date', width: 180 }
  ],
  // 新增和编辑弹窗配置
  form: {
    // 弹窗宽度
    width: '640px',
    // 表单 label 宽度
    labelWidth: '92px',
    // 新增弹窗标题
    addTitle: 'app.systemPost.dialog.create',
    // 编辑弹窗标题
    editTitle: 'app.systemPost.dialog.edit',
    // 新增时的默认值
    initialValues: {
      // 默认排序值
      postSort: 0,
      // 默认启用
      status: '0'
    },
    // 表单字段
    fields: [
      {
        prop: 'postName',
        label: 'app.systemPost.field.postName',
        type: 'input',
        required: true,
        placeholder: 'app.systemPost.placeholder.postName'
      },
      {
        prop: 'postCode',
        label: 'app.systemPost.field.postCode',
        type: 'input',
        required: true,
        placeholder: 'app.systemPost.placeholder.postCode'
      },
      {
        prop: 'postSort',
        label: 'app.systemPost.field.postSort',
        type: 'number',
        required: true,
        min: 0
      },
      {
        prop: 'status',
        label: 'app.systemPost.field.postStatus',
        type: 'radio',
        dict: 'sys_normal_disable'
      },
      {
        prop: 'remark',
        label: 'app.systemPost.field.remark',
        type: 'textarea',
        span: 'full',
        placeholder: 'app.systemPost.placeholder.remark'
      }
    ]
  }
};

export default systemPostSchema;
