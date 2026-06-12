<template>
  <div class="upload-file">
    <el-upload
      ref="fileUploadRef"
      multiple
      :action="uploadFileUrl"
      :before-upload="handleBeforeUpload"
      :data="uploadData"
      :file-list="fileList"
      :limit="limit"
      :accept="fileAccept"
      :on-error="handleUploadError"
      :on-exceed="handleExceed"
      :on-success="handleUploadSuccess"
      :show-file-list="false"
      :headers="headers"
      class="upload-file-uploader"
      v-if="!disabled"
    >
      <!-- 上传按钮 -->
      <el-button type="primary">选取文件</el-button>
    </el-upload>
    <!-- 上传提示 -->
    <div v-if="showTip && !disabled" class="el-upload__tip">
      请上传
      <template v-if="fileSize">
        大小不超过
        <b style="color: #f56c6c">{{ fileSize }}MB</b>
      </template>
      <template v-if="fileType">
        格式为
        <b style="color: #f56c6c">{{ fileType.join('/') }}</b>
      </template>
      的文件
    </div>
    <!-- 文件列表 -->
    <transition-group class="upload-file-list el-upload-list el-upload-list--text" name="el-fade-in-linear" tag="ul">
      <li v-for="(file, index) in fileList" :key="file.uid" class="el-upload-list__item ele-upload-list__item-content">
        <el-link :href="`${file.url}`" underline="never" target="_blank">
          <span class="el-icon-document">{{ getFileName(file.name) }}</span>
        </el-link>
        <div class="ele-upload-list__item-content-action">
          <el-button type="danger" v-if="!disabled" link @click="handleDelete(index)">删除</el-button>
        </div>
      </li>
    </transition-group>
  </div>
</template>

<script setup lang="ts">
import type { UploadFile, UploadRawFile, UploadUserFile } from 'element-plus';
import modal from '@/plugins/modal';
import { propTypes } from '@/utils/propTypes';
import { globalHeaders } from '@/utils/request';

interface CommonUploadResponse {
  code: number;
  msg?: string;
  fileName?: string;
  url?: string;
}

interface FileListItem extends UploadUserFile {
  storedPath: string;
}

type UploadExtraPrimitive = string | number | boolean;
type UploadExtraValue = UploadExtraPrimitive | null | undefined | UploadExtraValue[] | { [key: string]: UploadExtraValue };
type UploadExtraData = Record<string, UploadExtraValue>;

const props = defineProps({
  modelValue: {
    type: [String, Object, Array],
    default: () => []
  },
  // 数量限制
  limit: propTypes.number.def(5),
  // 大小限制(MB)
  fileSize: propTypes.number.def(5),
  // 文件类型, 例如['png', 'jpg', 'jpeg']
  fileType: propTypes.array.def(['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'pdf']),
  // 是否显示提示
  isShowTip: propTypes.bool.def(true),
  // 禁用组件（仅查看文件）
  disabled: propTypes.bool.def(false),
  // 上传附加表单数据，复杂值会序列化为 JSON 字符串。
  uploadExtraData: {
    type: Object as PropType<UploadExtraData>,
    default: undefined
  }
});

const emit = defineEmits(['update:modelValue']);
const number = ref(0);
const uploadList = ref<FileListItem[]>([]);

const baseUrl = import.meta.env.VITE_APP_BASE_API;
const uploadFileUrl = ref(`${baseUrl}/common/upload`);
const headers = computed(() => globalHeaders());

const fileList = ref<FileListItem[]>([]);
const showTip = computed(() => props.isShowTip && (props.fileType || props.fileSize));

const fileUploadRef = ref<ElUploadInstance>();

/** 将上传附加字段转换为 Element Plus 可提交的表单数据。 */
const uploadData = computed<Record<string, UploadExtraPrimitive>>(() => {
  const extraData = props.uploadExtraData;
  if (!extraData) {
    return {};
  }
  return Object.entries(extraData).reduce<Record<string, UploadExtraPrimitive>>((result, [key, value]) => {
    const formattedValue = formatUploadExtraValue(value);
    if (formattedValue !== undefined) {
      result[key] = formattedValue;
    }
    return result;
  }, {});
});

/** 序列化上传附加字段，避免对象值以 [object Object] 形式提交。 */
const formatUploadExtraValue = (value: UploadExtraValue): UploadExtraPrimitive | undefined => {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (Array.isArray(value) || typeof value === 'object') {
    return JSON.stringify(value);
  }
  return value;
};

// 监听 fileType 变化，更新 fileAccept
const fileAccept = computed(() => props.fileType.map(type => `.${type}`).join(','));

watch(
  () => props.modelValue,
  val => {
    if (val) {
      let temp = 1;
      const list = normalizeModelValue(val);
      fileList.value = list.map(item => ({
        ...item,
        uid: item.uid || new Date().getTime() + temp++
      }));
    } else {
      fileList.value = [];
      return [];
    }
  },
  { deep: true, immediate: true }
);

// 上传前校检格式和大小
const handleBeforeUpload = (file: UploadRawFile) => {
  // 校检文件类型
  if (props.fileType.length) {
    const fileName = file.name.split('.');
    const fileExt = fileName[fileName.length - 1];
    const isTypeOk = props.fileType.indexOf(fileExt) >= 0;
    if (!isTypeOk) {
      modal.msgError(`文件格式不正确, 请上传${props.fileType.join('/')}格式文件!`);
      return false;
    }
  }
  // 校检文件名是否包含特殊字符
  if (file.name.includes(',')) {
    modal.msgError('文件名不正确，不能包含英文逗号!');
    return false;
  }
  // 校检文件大小
  if (props.fileSize) {
    const isLt = file.size / 1024 / 1024 < props.fileSize;
    if (!isLt) {
      modal.msgError(`上传文件大小不能超过 ${props.fileSize} MB!`);
      return false;
    }
  }
  modal.loading('正在上传文件，请稍候...');
  number.value++;
  return true;
};

// 文件个数超出
const handleExceed = () => {
  modal.msgError(`上传文件数量不能超过 ${props.limit} 个!`);
};

// 上传失败
const handleUploadError = (_error: unknown, file: UploadFile) => {
  handleUploadFailure(file, '上传文件失败');
};

// 上传成功回调
const handleUploadSuccess = (res: CommonUploadResponse, file: UploadFile) => {
  if (res.code === 200) {
    try {
      const storedPath = resolveUploadedPath(res);
      uploadList.value.push({
        name: getFileName(storedPath),
        url: toDisplayUrl(storedPath),
        storedPath
      });
      uploadedSuccessfully();
    } catch (error) {
      handleUploadFailure(file, `上传文件响应异常：${formatUploadErrorMessage(error)}`);
    }
  } else {
    handleUploadFailure(file, res.msg || '上传文件失败');
  }
};

/** 回滚当前失败文件，并推动剩余上传队列继续完成收尾。 */
const handleUploadFailure = (file: UploadFile, message: string) => {
  fileUploadRef.value?.handleRemove(file);
  number.value = Math.max(number.value - 1, 0);
  if (number.value === 0) {
    uploadList.value = [];
  }
  modal.closeLoading();
  modal.msgError(message);
  uploadedSuccessfully();
};

/** 提取上传响应解析错误，避免把非 Error 对象直接显示成空内容。 */
const formatUploadErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string' && error) {
    return error;
  }
  return '未知响应解析错误';
};

// 删除文件
const handleDelete = (index: number) => {
  fileList.value.splice(index, 1);
  emit('update:modelValue', listToString(fileList.value));
};

// 上传结束处理
const uploadedSuccessfully = () => {
  if (number.value > 0 && uploadList.value.length === number.value) {
    fileList.value = fileList.value.filter(f => f.url !== undefined).concat(uploadList.value);
    uploadList.value = [];
    number.value = 0;
    emit('update:modelValue', listToString(fileList.value));
    modal.closeLoading();
  }
};

// 获取文件名称
const getFileName = (name: string) => {
  // 如果是url那么取最后的名字 如果不是直接返回
  if (name.lastIndexOf('/') > -1) {
    return name.slice(name.lastIndexOf('/') + 1);
  } else {
    return name;
  }
};

/**
 * 将字符串、数组或旧对象值转换为 RuoYi.Net 文件路径列表。
 */
const normalizeModelValue = (value: unknown): FileListItem[] => {
  const rawList = Array.isArray(value) ? value : typeof value === 'object' ? [value] : String(value).split(',');
  return rawList
    .filter(item => Boolean(item))
    .map(item => {
      if (typeof item === 'string' || typeof item === 'number') {
        const storedPath = stripBaseUrl(String(item));
        return {
          name: getFileName(storedPath),
          url: toDisplayUrl(storedPath),
          storedPath
        };
      }
      const rawItem = item as Partial<FileListItem>;
      const storedPath = stripBaseUrl(rawItem.storedPath || rawItem.url || rawItem.name || '');
      return {
        name: rawItem.name || getFileName(storedPath),
        url: toDisplayUrl(storedPath),
        storedPath
      };
    });
};

/**
 * 解析 RuoYi.Net 上传响应中的持久化文件路径。
 */
const resolveUploadedPath = (res: CommonUploadResponse): string => {
  const fileName = res.fileName || res.url;
  if (!fileName) {
    throw new Error('/common/upload 响应缺少 fileName/url');
  }
  return stripBaseUrl(fileName);
};

/**
 * 将后端文件路径转换为浏览器可访问地址。
 */
const toDisplayUrl = (path: string): string => {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
};

/**
 * 存储表单值时去掉当前 API 前缀，保持与 RuoYi.Net Vue 端一致的相对路径。
 */
const stripBaseUrl = (url: string): string => {
  if (url.startsWith(baseUrl)) {
    return url.slice(baseUrl.length);
  }
  return url;
};

// 对象转成指定字符串分隔
const listToString = (list: FileListItem[], separator?: string) => {
  let strs = '';
  const normalizedSeparator = separator || ',';
  list.forEach(item => {
    if (item.storedPath && !item.storedPath.startsWith('blob:')) {
      strs += stripBaseUrl(item.storedPath) + normalizedSeparator;
    }
  });
  return strs != '' ? strs.substring(0, strs.length - 1) : '';
};
</script>

<style lang="scss" scoped>
.upload-file-uploader {
  margin-bottom: 8px;
}

.upload-file-list .el-upload-list__item {
  min-height: var(--app-control-height);
  padding: 0 10px;
  border: 1px solid var(--app-surface-border);
  border-radius: var(--app-radius-md);
  line-height: var(--app-control-height);
  margin-bottom: 8px;
  position: relative;
  background: var(--app-surface-bg);
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease;

  &:hover {
    border-color: var(--app-accent-border);
    background: var(--app-accent-subtle);
  }
}

.upload-file-list .ele-upload-list__item-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: inherit;
  gap: 12px;
}

.ele-upload-list__item-content-action .el-link {
  margin-right: 10px;
}
</style>
