import { reactive, type Ref } from 'vue';
import { ElMessageBox } from 'element-plus';
import { download as requestDownload, globalHeaders } from '@/utils/request';
import { formatImportResultMessage } from './userModel';

type UserI18nTranslate = (key: string) => string;

interface UseUserImportDialogOptions {
  /** 上传组件实例，组合式函数通过它手动提交和清理导入文件。 */
  uploadRef: Ref<ElUploadInstance | undefined>;
  /** 导入成功后的列表刷新入口，由页面提供以保持主列表查询条件不变。 */
  refreshUserList: () => void | Promise<void>;
  /** 页面 i18n 翻译函数，导入弹窗文案仍使用用户管理语言包。 */
  t: UserI18nTranslate;
}

interface UserImportResponse {
  msg?: unknown;
}

/**
 * 管理用户导入弹窗的上传状态、模板下载和结果展示流程。
 *
 * @remarks
 * 该流程独立于用户新增/编辑弹窗，抽出后 `index.vue` 不再同时维护 CRUD 表单和上传状态。
 */
export function useUserImportDialog(options: UseUserImportDialogOptions) {
  const upload = reactive<ImportOption>({
    open: false,
    title: '',
    isUploading: false,
    updateSupport: 0,
    headers: globalHeaders(),
    url: import.meta.env.VITE_APP_BASE_API + '/system/user/importData'
  });

  /** 打开用户导入弹窗，上传文件队列由弹窗内 `el-upload` 维护。 */
  function handleImport(): void {
    upload.open = true;
  }

  /** 下载用户导入模板，文件名使用时间戳避免覆盖本地下载。 */
  function importTemplate(): void {
    requestDownload('system/user/importTemplate', {}, `user_template_${new Date().getTime()}.xlsx`);
  }

  /** 文件上传开始后锁定确认按钮，避免重复提交同一份导入文件。 */
  function handleFileUploadProgress(): void {
    upload.isUploading = true;
  }

  /** 文件上传成功后展示后端导入结果，并刷新当前用户列表。 */
  function handleFileSuccess(response: UserImportResponse, file: UploadFile): void {
    upload.open = false;
    upload.isUploading = false;
    options.uploadRef.value?.handleRemove(file);
    ElMessageBox.alert(formatImportResultMessage(response.msg), options.t('app.systemUser.importResultTitle'), {
      customClass: 'import-result-box'
    });
    void options.refreshUserList();
  }

  /** 提交上传组件中的待导入文件。 */
  function submitFileForm(): void {
    options.uploadRef.value?.submit();
  }

  return {
    upload,
    handleImport,
    importTemplate,
    handleFileUploadProgress,
    handleFileSuccess,
    submitFileForm
  };
}
