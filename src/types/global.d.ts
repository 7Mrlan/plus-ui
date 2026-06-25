import { LanguageEnum } from '@/enums/LanguageEnum';
import { NavTypeEnum } from '@/enums/NavTypeEnum';

declare global {
  /**
   * 列显隐配置项。
   */
  interface FieldOption {
    /** 列配置唯一编号。 */
    key: number;
    /** 展示给用户的列标题。 */
    label: string;
    /** 当前列是否可见。 */
    visible: boolean;
    /** 分组列的子列配置。 */
    children?: Array<FieldOption>;
  }

  /**
   * 通用弹窗状态。
   */
  interface DialogOption {
    /**
     * 弹窗标题
     */
    title?: string;
    /**
     * 是否显示
     */
    visible: boolean;
  }

  /**
   * 上传组件基础配置。
   */
  interface UploadOption {
    /** 上传请求头，通常包含认证 token。 */
    headers: { [key: string]: any };

    /** 上传接口完整地址。 */
    url: string;
  }

  /**
   * 导入弹窗配置。
   */
  interface ImportOption extends UploadOption {
    /** 是否显示导入弹窗。 */
    open: boolean;
    /** 导入弹窗标题。 */
    title: string;
    /** 上传中状态；为 true 时禁用重复上传。 */
    isUploading: boolean;

    /** 是否允许后端更新已存在的数据，沿用 RuoYi 导入模板的 0/1 语义。 */
    updateSupport: number;

    /** 上传流程扩展参数。 */
    [key: string]: any;
  }
  /**
   * 字典数据展示配置。
   */
  interface DictDataOption {
    /** 字典标签。 */
    label: string;
    /** 字典提交值，通常来自后端字典接口的 dictValue。 */
    value: string;
    /** Element Plus tag 视觉类型，用于字典标签颜色。 */
    elTagType?: ElTagType;
    /** 自定义 tag class，用于后端字典配置的特殊颜色。 */
    elTagClass?: string;
  }

  /**
   * 后端基础审计字段。
   */
  interface BaseEntity {
    /** 创建人标识或名称。 */
    createBy?: string | number | null;
    /** 创建部门标识或名称。 */
    createDept?: string | number | null;
    /** 创建时间字符串。 */
    createTime?: string;
    /** 更新人标识或名称。 */
    updateBy?: string | number | null;
    /** 更新时间字符串或时间戳。 */
    updateTime?: string | number | null;
  }

  /**
   * 页面标准表单、查询和校验规则容器。
   *
   * @typeParam T - 表单数据类型。
   * @typeParam D - 查询参数类型。
   */
  interface PageData<T, D> {
    /** 新增或编辑弹窗使用的表单模型。 */
    form: T;
    /** 列表查询参数。 */
    queryParams: D;
    /** Element Plus 表单校验规则。 */
    rules: ElFormRules;
  }
  /**
   * RuoYi 风格分页查询参数。
   */
  interface PageQuery {
    /** 当前页码，从 1 开始。 */
    pageNum: number;
    /** 每页条数。 */
    pageSize: number;
  }

  /**
   * 布局设置项。
   */
  interface LayoutSetting {
    /**
     * 默认布局
     */
    navType: NavTypeEnum;

    /**
     * 是否显示多标签导航
     */
    tagsView: boolean;
    /**
     * 是否持久化标签页
     */
    tagsViewPersist: boolean;
    /**
     * 显示页签图标
     */
    tagsIcon: boolean;
    /**
     * 是否固定头部
     */
    fixedHeader: boolean;
    /**
     * 是否显示侧边栏Logo
     */
    sidebarLogo: boolean;
    /**
     * 是否显示动态标题
     */
    dynamicTitle: boolean;
    /**
     * 侧边栏主题 theme-dark | theme-light
     */
    sideTheme: string;
    /**
     * 主题模式
     */
    theme: string;
    /**
     * 页面圆角大小
     */
    radiusBase: number;
  }

  /**
   * 前端默认系统设置。
   */
  interface DefaultSettings extends LayoutSetting {
    /**
     * 网页标题
     */
    title: string;

    /**
     * 是否显示系统布局设置
     */
    showSettings: boolean;

    /**
     * 导航栏布局
     */
    layout: string;

    /**
     * 布局大小
     */
    size: 'large' | 'default' | 'small';

    /**
     * 当前界面语言。
     */
    language: LanguageEnum;

    /**
     * 是否启用动画效果
     */
    animationEnable: boolean;
    /**
     *  是否启用暗黑模式
     *
     * true:暗黑模式
     * false: 明亮模式
     */
    dark: boolean;
  }
}
