import type * as ep from 'element-plus';
declare global {
  /** Element Plus 标签组件允许的类型值，供字典标签和状态标签复用。 */
  type ElTagType = 'primary' | 'success' | 'info' | 'warning' | 'danger';
  /** Element Plus 表单实例类型，用于表单校验、重置和清理校验状态。 */
  type ElFormInstance = ep.FormInstance;
  /** Element Plus 表格实例类型，用于选择、排序和滚动等表格实例操作。 */
  type ElTableInstance = ep.TableInstance;
  /** Element Plus 上传组件实例类型，用于手动提交或清理上传队列。 */
  type ElUploadInstance = ep.UploadInstance;
  /** Element Plus 滚动条实例类型，用于页面或面板滚动控制。 */
  type ElScrollbarInstance = ep.ScrollbarInstance;
  /** Element Plus 输入框实例类型，用于 focus、blur 等输入控件操作。 */
  type ElInputInstance = ep.InputInstance;
  /** Element Plus 数字输入框实例类型，用于 Cron 等数值控件 ref。 */
  type ElInputNumberInstance = ep.InputNumberInstance;
  /** Element Plus 单选框实例类型。 */
  type ElRadioInstance = ep.RadioInstance;
  /** Element Plus 单选框组实例类型。 */
  type ElRadioGroupInstance = ep.RadioGroupInstance;
  /** Element Plus 单选按钮实例类型。 */
  type ElRadioButtonInstance = ep.RadioButtonInstance;
  /** Element Plus 复选框实例类型。 */
  type ElCheckboxInstance = ep.CheckboxInstance;
  /** Element Plus 开关实例类型。 */
  type ElSwitchInstance = ep.SwitchInstance;
  /** Element Plus 级联选择器实例类型。 */
  type ElCascaderInstance = ep.CascaderInstance;
  /** Element Plus 颜色选择器实例类型。 */
  type ElColorPickerInstance = ep.ColorPickerInstance;
  /** Element Plus 评分组件实例类型。 */
  type ElRateInstance = ep.RateInstance;
  /** Element Plus 滑块实例类型。 */
  type ElSliderInstance = ep.SliderInstance;

  /** Element Plus 树组件实例类型，使用组件构造类型推导。 */
  type ElTreeInstance = InstanceType<typeof ep.ElTree>;
  /** Element Plus 树选择组件实例类型，使用组件构造类型推导。 */
  type ElTreeSelectInstance = InstanceType<typeof ep.ElTreeSelect>;
  /** Element Plus 选择器实例类型，使用组件构造类型推导。 */
  type ElSelectInstance = InstanceType<typeof ep.ElSelect>;
  /** Element Plus 卡片组件实例类型，使用组件构造类型推导。 */
  type ElCardInstance = InstanceType<typeof ep.ElCard>;
  /** Element Plus 弹窗组件实例类型，使用组件构造类型推导。 */
  type ElDialogInstance = InstanceType<typeof ep.ElDialog>;
  /** Element Plus 复选框组实例类型，使用组件构造类型推导。 */
  type ElCheckboxGroupInstance = InstanceType<typeof ep.ElCheckboxGroup>;
  /** Element Plus 日期选择器实例类型，使用组件构造类型推导。 */
  type ElDatePickerInstance = InstanceType<typeof ep.ElDatePicker>;
  /** Element Plus 时间选择器实例类型，使用组件构造类型推导。 */
  type ElTimePickerInstance = InstanceType<typeof ep.ElTimePicker>;
  /** Element Plus 时间下拉选择器实例类型，使用组件构造类型推导。 */
  type ElTimeSelectInstance = InstanceType<typeof ep.ElTimeSelect>;

  /** Element Plus Transfer 组件 key 类型。 */
  type TransferKey = ep.TransferKey;
  /** Element Plus 复选框值类型，兼容 string、number 和 boolean。 */
  type CheckboxValueType = ep.CheckboxValueType;
  /** Element Plus 表单规则类型，供页面 rules 直接声明。 */
  type ElFormRules = ep.FormRules;
  /** Element Plus 日期组件 v-model 支持的值类型。 */
  type DateModelType = ep.DateModelType;
  /** Element Plus 上传文件项类型。 */
  type UploadFile = ep.UploadFile;
}
