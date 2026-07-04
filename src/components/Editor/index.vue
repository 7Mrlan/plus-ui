<template>
  <div class="editor-shell">
    <EditorToolbar :editor="editorRef" :default-config="toolbarConfig" mode="default" class="editor-toolbar" />
    <div class="editor-body" :style="styles">
      <WangEditor
        v-model="content"
        :default-config="editorConfig"
        mode="default"
        class="editor-content"
        @onCreated="handleCreated"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import '@wangeditor-next/editor/dist/css/style.css';
import type { IDomEditor, IEditorConfig, IToolbarConfig } from '@wangeditor-next/editor';
import { Editor as WangEditor, Toolbar as EditorToolbar } from '@wangeditor-next/editor-for-vue';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';
import { propTypes } from '@/utils/propTypes';
import { globalHeaders } from '@/utils/request';
import type { CommonUploadResponse } from '@/utils/upload';
import {
  assertCommonUploadResponse,
  buildUploadUrl,
  getUploadDisplayBaseUrl,
  resolveCommonUploadPath,
  stripUploadBaseUrls,
  toUploadDisplayUrl,
  UPLOAD_FILE_PATH
} from '@/utils/upload';

interface CommonUploadResult {
  url: string;
  fileName: string;
}

const props = defineProps({
  /* 编辑器的内容 */
  modelValue: propTypes.string,
  /* 高度 */
  height: propTypes.number.def(400),
  /* 最小高度 */
  minHeight: propTypes.number.def(400),
  /* 只读 */
  readOnly: propTypes.bool.def(false),
  /* 图片上传文件大小限制(MB) */
  fileSize: propTypes.number.def(5),
  /* 视频上传文件大小限制(MB) */
  videoSize: propTypes.number.def(100),
  /* 类型（base64格式、url格式），url模式下直接保存后端返回的可访问文件地址 */
  type: propTypes.string.def('url')
});

const emit = defineEmits(['update:modelValue']);
const { t } = useAppI18n();

const editorRef = shallowRef<IDomEditor>();
const content = ref('');

const baseUrl = import.meta.env.VITE_APP_BASE_API;
const displayBaseUrl = getUploadDisplayBaseUrl();
const uploadFileUrl = buildUploadUrl(baseUrl, UPLOAD_FILE_PATH, {});

// 编辑器主体高度由外部尺寸参数推导，避免第三方编辑器内部反复猜测容器高度。
const styles = computed(() => {
  const style: Record<string, string> = {};
  if (props.minHeight) {
    style.minHeight = `${props.minHeight}px`;
  }
  if (props.height) {
    style.height = `${props.height}px`;
  }
  return style;
});

// 工具栏配置要随上传模式变化，禁用远程上传时必须同步移除对应菜单。
const toolbarConfig = computed<Partial<IToolbarConfig>>(() => {
  const excludeKeys = ['fullScreen'];

  if (!props.type) {
    excludeKeys.push('uploadImage');
    excludeKeys.push('uploadVideo');
  }

  return {
    modalAppendToBody: false,
    excludeKeys
  };
});

/* ==================== RuoYi.Net 上传 ==================== */

/**
 * 将编辑器内的图片或视频上传到后端通用上传接口。
 */
const uploadToCommon = async (file: File, url: string, uploadPath: string): Promise<CommonUploadResult> => {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(url, {
    method: 'POST',
    headers: globalHeaders(),
    body: formData
  });
  const data = assertCommonUploadResponse(await res.json(), {
    method: 'POST',
    url,
    requestData: formData
  });

  if (!res.ok || data.code !== 200) {
    throw new Error(data.msg || t('app.upload.failed'));
  }

  const fileName = resolveCommonUploadPath(data, uploadPath);

  return {
    fileName: stripUploadBaseUrls([displayBaseUrl, baseUrl], fileName),
    url: toUploadDisplayUrl(displayBaseUrl, fileName)
  };
};

/* ==================== 文件校验 ==================== */

const validateImageFile = (file: File) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg', 'image/svg+xml'];
  if (!allowedTypes.includes(file.type)) {
    modal.msgError(t('app.upload.imageInvalidType', { types: 'jpeg/jpg/png/svg' }));
    return false;
  }

  if (props.fileSize) {
    const isLt = file.size / 1024 / 1024 < props.fileSize;
    if (!isLt) {
      modal.msgError(t('app.upload.imageInvalidSize', { size: props.fileSize }));
      return false;
    }
  }

  return true;
};

const validateVideoFile = (file: File) => {
  const allowedTypes = ['video/mp4', 'video/webm', 'video/ogg'];
  if (!allowedTypes.includes(file.type)) {
    modal.msgError(t('app.upload.videoInvalidType', { types: 'mp4/webm/ogg' }));
    return false;
  }

  if (props.videoSize) {
    const isLt = file.size / 1024 / 1024 < props.videoSize;
    if (!isLt) {
      modal.msgError(t('app.upload.videoInvalidSize', { size: props.videoSize }));
      return false;
    }
  }

  return true;
};

/* ==================== wangeditor 菜单配置 ==================== */

const getUploadImageMenuConfig = () => {
  if (props.type === 'base64') {
    return {
      allowedFileTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml'],
      customUpload(file: File, insertFn: (url: string, alt?: string, href?: string) => void) {
        if (!validateImageFile(file)) return;

        modal.loading(t('app.upload.imageUploading'));
        const reader = new FileReader();

        reader.onload = () => {
          insertFn(reader.result as string, file.name);
          modal.closeLoading();
        };

        reader.onerror = () => {
          modal.msgError(t('app.upload.imageInsertFailed'));
          modal.closeLoading();
        };

        reader.readAsDataURL(file);
      }
    };
  }

  return {
    allowedFileTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml'],
    async customUpload(file: File, insertFn: (url: string, alt?: string, href?: string) => void) {
      if (!validateImageFile(file)) return;

      modal.loading(t('app.upload.imageUploading'));
      try {
        const result = await uploadToCommon(file, uploadFileUrl, UPLOAD_FILE_PATH);
        insertFn(result.url, file.name, result.url);
      } catch (error) {
        console.warn('图片上传失败', error);
        modal.msgError(error instanceof Error ? error.message : t('app.upload.imageUploadFailed'));
      } finally {
        modal.closeLoading();
      }
    }
  };
};

const getUploadVideoMenuConfig = () => ({
  allowedFileTypes: ['video/mp4', 'video/webm', 'video/ogg'],
  async customUpload(file: File, insertFn: (url: string, poster?: string) => void) {
    if (!validateVideoFile(file)) return;

    modal.loading(t('app.upload.videoUploading'));
    try {
      const result = await uploadToCommon(file, uploadFileUrl, UPLOAD_FILE_PATH);
      insertFn(result.url);
    } catch (error) {
      console.warn('视频上传失败', error);
      modal.msgError(error instanceof Error ? error.message : t('app.upload.videoUploadFailed'));
    } finally {
      modal.closeLoading();
    }
  }
});

// wangeditor 菜单在这里绑定项目上传契约，文件校验、上传和插入 URL 保持同一入口。
const editorConfig = computed<Partial<IEditorConfig>>(() => ({
  placeholder: t('app.upload.editorPlaceholder'),
  autoFocus: false,
  MENU_CONF: {
    uploadImage: getUploadImageMenuConfig() as any,
    uploadVideo: getUploadVideoMenuConfig() as any
  }
}));

/* ==================== 双向数据绑定 ==================== */

const syncReadOnly = () => {
  const editor = editorRef.value;
  if (!editor) {
    return;
  }

  if (props.readOnly) {
    editor.disable();
  } else {
    editor.enable();
  }
};

watch(
  () => props.modelValue,
  value => {
    const nextValue = value || '';

    if (nextValue !== content.value) {
      content.value = nextValue;
    }
  },
  { immediate: true }
);

watch(content, value => {
  if (value !== props.modelValue) {
    emit('update:modelValue', value);
  }
});

watch(
  () => props.readOnly,
  () => {
    syncReadOnly();
  }
);

const handleCreated = (editor: IDomEditor) => {
  editorRef.value = editor;
  syncReadOnly();
};

onBeforeUnmount(() => {
  editorRef.value?.destroy();
});
</script>

<style scoped>
.editor-shell {
  border: 1px solid var(--app-surface-border);
  border-radius: var(--app-radius-base);
  overflow: hidden;
  background: var(--app-surface-bg);
}

.editor-toolbar {
  min-height: var(--app-control-height);
  border-bottom: 1px solid var(--app-surface-border);
  background: var(--app-surface-muted);
}

.editor-body {
  display: flex;
  flex-direction: column;
}

.editor-content {
  height: 100%;
}

.editor-shell :deep(.w-e-toolbar) {
  border: 0 !important;
  background-color: transparent;
}

.editor-shell :deep(.w-e-bar-item button) {
  min-width: var(--app-control-height);
  height: var(--app-control-height);
  border-radius: var(--app-radius-md);
}

.editor-shell :deep(.w-e-bar-item button:hover) {
  color: var(--app-accent-strong);
  background: var(--app-accent-subtle);
}

.editor-shell :deep(.w-e-text-container) {
  border: 0 !important;
  background-color: transparent;
  color: var(--app-text-title);
  font-size: var(--app-font-size-base);
  line-height: var(--app-line-height-base);
}

.editor-shell :deep(.w-e-text-container [data-slate-editor]) {
  min-height: inherit;
}
</style>
