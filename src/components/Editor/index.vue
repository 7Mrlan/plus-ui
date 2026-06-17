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
import { propTypes } from '@/utils/propTypes';
import { globalHeaders } from '@/utils/request';
import type { CommonUploadResponse } from '@/utils/upload';
import { buildUploadUrl, UPLOAD_FILE_PATH, UPLOAD_IMAGE_PATH } from '@/utils/upload';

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

const editorRef = shallowRef<IDomEditor>();
const content = ref('');

const baseUrl = import.meta.env.VITE_APP_BASE_API;
const uploadImageUrl = buildUploadUrl(baseUrl, UPLOAD_IMAGE_PATH, {});
const uploadFileUrl = buildUploadUrl(baseUrl, UPLOAD_FILE_PATH, {});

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
const uploadToCommon = async (file: File, url: string): Promise<CommonUploadResult> => {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(url, {
    method: 'POST',
    headers: globalHeaders(),
    body: formData
  });
  const data = (await res.json()) as CommonUploadResponse;

  if (!res.ok || data.code !== 200) {
    throw new Error(data.msg || `上传失败：url=${url}, status=${res.status}`);
  }

  const fileName = data.fileName || data.url;
  if (!fileName) {
    throw new Error('上传响应缺少 fileName/url');
  }

  return {
    fileName: stripBaseUrl(fileName),
    url: toDisplayUrl(fileName)
  };
};

/**
 * 将后端返回的文件路径转换为编辑器可访问地址。
 */
const toDisplayUrl = (path: string): string => {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
};

/**
 * 去掉当前 API 前缀，保留与 RuoYi.Net 上传响应一致的文件路径。
 */
const stripBaseUrl = (url: string): string => {
  if (url.startsWith(baseUrl)) {
    return url.slice(baseUrl.length);
  }
  return url;
};

/* ==================== 文件校验 ==================== */

const validateImageFile = (file: File) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg', 'image/svg+xml'];
  if (!allowedTypes.includes(file.type)) {
    modal.msgError('图片格式错误!');
    return false;
  }

  if (props.fileSize) {
    const isLt = file.size / 1024 / 1024 < props.fileSize;
    if (!isLt) {
      modal.msgError(`上传图片大小不能超过 ${props.fileSize} MB!`);
      return false;
    }
  }

  return true;
};

const validateVideoFile = (file: File) => {
  const allowedTypes = ['video/mp4', 'video/webm', 'video/ogg'];
  if (!allowedTypes.includes(file.type)) {
    modal.msgError('视频格式错误, 请上传 mp4/webm/ogg 格式!');
    return false;
  }

  if (props.videoSize) {
    const isLt = file.size / 1024 / 1024 < props.videoSize;
    if (!isLt) {
      modal.msgError(`上传视频大小不能超过 ${props.videoSize} MB!`);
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

        modal.loading('正在上传图片，请稍候...');
        const reader = new FileReader();

        reader.onload = () => {
          insertFn(reader.result as string, file.name);
          modal.closeLoading();
        };

        reader.onerror = () => {
          modal.msgError('图片插入失败');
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

      modal.loading('正在上传图片，请稍候...');
      try {
        const result = await uploadToCommon(file, uploadImageUrl);
        insertFn(result.url, file.name, result.url);
      } catch (error) {
        console.warn('图片上传失败', error);
        modal.msgError(error instanceof Error ? error.message : '图片上传失败');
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

    modal.loading('正在上传视频，请稍候...');
    try {
      const result = await uploadToCommon(file, uploadFileUrl);
      insertFn(result.url);
    } catch (error) {
      console.warn('视频上传失败', error);
      modal.msgError(error instanceof Error ? error.message : '视频上传失败');
    } finally {
      modal.closeLoading();
    }
  }
});

const editorConfig = computed<Partial<IEditorConfig>>(() => ({
  placeholder: '请输入内容',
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
