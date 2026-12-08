<template>
  <div class="component-upload-image">
    <el-upload
      ref="imageUploadRef"
      multiple
      :action="uploadImgUrl"
      list-type="picture-card"
      :on-success="handleUploadSuccess"
      :before-upload="handleBeforeUpload"
      :data="uploadData"
      :limit="limit"
      :disabled="disabled"
      :accept="fileAccept"
      :on-error="handleUploadError"
      :on-exceed="handleExceed"
      :before-remove="handleBeforeRemove"
      :show-file-list="true"
      :headers="headers"
      :file-list="fileList"
      :on-preview="handlePictureCardPreview"
      :class="{ hide: fileList.length >= limit }"
    >
      <el-icon v-if="!disabled" class="avatar-uploader-icon">
        <plus />
      </el-icon>
    </el-upload>
    <!-- 上传提示 -->
    <div v-if="showTip" class="el-upload__tip">
      {{ t('app.upload.uploadPrefix') }}
      <template v-if="fileSize">
        {{ t('app.upload.uploadSizePrefix') }}
        <b style="color: #f56c6c">{{ fileSize }}MB</b>
      </template>
      <template v-if="fileType">
        {{ t('app.upload.uploadTypePrefix') }}
        <b style="color: #f56c6c">{{ fileType.join('/') }}</b>
      </template>
      {{ t('app.upload.uploadSuffix') }}
    </div>

    <el-dialog v-model="dialogVisible" :title="t('app.upload.preview')" width="800px" append-to-body>
      <img :src="dialogImageUrl" style="display: block; max-width: 100%; margin: 0 auto" />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import type { UploadFile, UploadRawFile, UploadUserFile } from 'element-plus';
import { compressAccurately } from 'image-conversion';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';
import { propTypes } from '@/utils/propTypes';
import { globalHeaders } from '@/utils/request';
import type { CommonUploadResponse, UploadExtraData } from '@/utils/upload';
import {
  assertCommonUploadResponse,
  buildUploadUrl,
  getUploadDisplayBaseUrl,
  normalizeUploadExtraData,
  resolveCommonUploadPath,
  stripUploadBaseUrls,
  toUploadDisplayUrl,
  UPLOAD_FILE_PATH
} from '@/utils/upload';

interface ImageListItem extends UploadUserFile {
  storedPath: string;
}

const props = defineProps({
  modelValue: {
    type: [String, Object, Array],
    default: () => []
  },
  // 图片数量限制
  limit: propTypes.number.def(5),
  // 大小限制(MB)
  fileSize: propTypes.number.def(5),
  // 文件类型, 例如['png', 'jpg', 'jpeg']
  fileType: propTypes.array.def(['png', 'jpg', 'jpeg']),
  // 是否显示提示
  isShowTip: {
    type: Boolean,
    default: true
  },
  // 是否支持压缩，默认否
  compressSupport: {
    type: Boolean,
    default: false
  },
  // 压缩目标大小，单位KB。默认300KB以上文件才压缩，并压缩至300KB以内
  compressTargetSize: propTypes.number.def(300),
  // 上传附加请求参数，复杂值会序列化为 JSON 字符串。
  uploadExtraData: {
    type: Object as PropType<UploadExtraData>,
    default: undefined
  },
  // 是否禁用上传和删除，仅保留预览
  disabled: propTypes.bool.def(false)
});

const emit = defineEmits(['update:modelValue']);
const { t } = useAppI18n();
const number = ref(0);
const uploadList = ref<ImageListItem[]>([]);
const dialogImageUrl = ref('');
// 弹窗可见状态由组件内部托管，关闭后才能安全重置临时编辑状态。
const dialogVisible = ref(false);

const baseUrl = import.meta.env.VITE_APP_BASE_API;
const displayBaseUrl = getUploadDisplayBaseUrl();
// 上传请求头来自全局请求上下文，确保文件上传和普通接口共享 token、租户等认证信息。
const headers = computed(() => globalHeaders());

const fileList = ref<ImageListItem[]>([]);
const showTip = computed(() => props.isShowTip && (props.fileType || props.fileSize));

const imageUploadRef = ref<ElUploadInstance>();

/** 将上传附加字段转换为 Element Plus 可提交的参数。 */
const uploadData = computed(() => normalizeUploadExtraData(props.uploadExtraData));
const uploadImgUrl = computed(() => buildUploadUrl(baseUrl, UPLOAD_FILE_PATH, uploadData.value));

// 监听 fileType 变化，更新 fileAccept
const fileAccept = computed(() => props.fileType.map(type => `.${type}`).join(','));

/** 上传前loading加载 */
const handleBeforeUpload = (file: UploadRawFile) => {
  let isImg = false;
  if (props.fileType.length) {
    let fileExtension = '';
    if (file.name.lastIndexOf('.') > -1) {
      fileExtension = file.name.slice(file.name.lastIndexOf('.') + 1);
    }
    isImg = props.fileType.some((type: any) => {
      if (file.type.indexOf(type) > -1) return true;
      if (fileExtension && fileExtension.indexOf(type) > -1) return true;
      return false;
    });
  } else {
    isImg = file.type.indexOf('image') > -1;
  }
  if (!isImg) {
    modal.msgError(t('app.upload.imageInvalidType', { types: props.fileType.join('/') }));
    return false;
  }
  if (file.name.includes(',')) {
    modal.msgError(t('app.upload.invalidName'));
    return false;
  }
  if (props.fileSize) {
    const isLt = file.size / 1024 / 1024 < props.fileSize;
    if (!isLt) {
      modal.msgError(t('app.upload.imageInvalidSize', { size: props.fileSize }));
      return false;
    }
  }

  //压缩图片，开启压缩并且大于指定的压缩大小时才压缩
  if (props.compressSupport && file.size / 1024 > props.compressTargetSize) {
    modal.loading(t('app.upload.imageUploading'));
    number.value++;
    return compressAccurately(file, props.compressTargetSize);
  } else {
    modal.loading(t('app.upload.imageUploading'));
    number.value++;
  }
};

// 文件个数超出
const handleExceed = () => {
  modal.msgError(t('app.upload.limitExceeded', { limit: props.limit }));
};

// 上传成功回调
const handleUploadSuccess = (rawResponse: unknown, file: UploadFile) => {
  let res: CommonUploadResponse;
  try {
    res = assertCommonUploadResponse(rawResponse, {
      method: 'POST',
      url: uploadImgUrl.value,
      requestData: uploadData.value
    });
  } catch (error) {
    handleUploadFailure(file, t('app.upload.imageResponseError', { message: formatUploadErrorMessage(error) }));
    return;
  }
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
      handleUploadFailure(file, t('app.upload.imageResponseError', { message: formatUploadErrorMessage(error) }));
    }
  } else {
    handleUploadFailure(file, res.msg || t('app.upload.imageFailed'));
  }
};

/** 回滚当前失败图片，并推动剩余上传队列继续完成收尾。 */
const handleUploadFailure = (file: UploadFile, message: string) => {
  imageUploadRef.value?.handleRemove(file);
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
  return t('app.upload.unknownResponseError');
};

// 删除图片
const handleDelete = (file: UploadFile): boolean => {
  const findex = fileList.value.map(f => f.name).indexOf(file.name);
  if (findex > -1 && uploadList.value.length === number.value) {
    fileList.value.splice(findex, 1);
    emit('update:modelValue', listToString(fileList.value));
    return false;
  }
  return true;
};

/** 禁用态只允许预览，阻止删除已有图片。 */
const handleBeforeRemove = (file: UploadFile): boolean => {
  return props.disabled ? false : handleDelete(file);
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

// 上传失败
const handleUploadError = (_error: unknown, file: UploadFile) => {
  handleUploadFailure(file, t('app.upload.imageFailed'));
};

// 预览
const handlePictureCardPreview = (file: any) => {
  dialogImageUrl.value = file.url;
  dialogVisible.value = true;
};

/**
 * 将字符串、数组或对象值转换为图片上传组件可回显的文件列表。
 */
const normalizeModelValue = (value: unknown): ImageListItem[] => {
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
      const rawItem = item as Partial<ImageListItem>;
      const storedPath = stripBaseUrl(rawItem.storedPath || rawItem.url || rawItem.name || '');
      return {
        name: rawItem.name || getFileName(storedPath),
        url: toDisplayUrl(storedPath),
        storedPath
      };
    });
};

/**
 * 解析 RuoYi.Net 上传响应中的相对文件路径。
 */
const resolveUploadedPath = (res: CommonUploadResponse): string => {
  return stripBaseUrl(resolveCommonUploadPath(res, UPLOAD_FILE_PATH));
};

/**
 * 将后端图片路径转换为浏览器可预览地址。
 */
const toDisplayUrl = (path: string): string => {
  return toUploadDisplayUrl(displayBaseUrl, path);
};

/**
 * 取文件路径中的文件名用于 Element Plus 文件列表显示和删除匹配。
 */
const getFileName = (name: string): string => {
  if (name.lastIndexOf('/') > -1) {
    return name.slice(name.lastIndexOf('/') + 1);
  }
  return name;
};

/**
 * 表单存储时去掉当前 API 前缀，避免保存环境相关完整地址。
 */
const stripBaseUrl = (url: string): string => {
  return stripUploadBaseUrls([displayBaseUrl, baseUrl], url);
};

// 对象转成指定字符串分隔
const listToString = (list: ImageListItem[], separator?: string) => {
  let strs = '';
  const normalizedSeparator = separator || ',';
  for (const i in list) {
    if (list[i].storedPath && list[i].storedPath.indexOf('blob:') !== 0) {
      strs += stripBaseUrl(list[i].storedPath) + normalizedSeparator;
    }
  }
  return strs != '' ? strs.substring(0, strs.length - 1) : '';
};

watch(
  () => props.modelValue,
  val => {
    if (val) {
      fileList.value = normalizeModelValue(val);
    } else {
      fileList.value = [];
      return [];
    }
  },
  { deep: true, immediate: true }
);
</script>

<style lang="scss" scoped>
// .el-upload--picture-card 控制加号部分
:deep(.hide .el-upload--picture-card) {
  display: none;
}
</style>
