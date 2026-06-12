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
      :accept="fileAccept"
      :on-error="handleUploadError"
      :on-exceed="handleExceed"
      :before-remove="handleDelete"
      :show-file-list="true"
      :headers="headers"
      :file-list="fileList"
      :on-preview="handlePictureCardPreview"
      :class="{ hide: fileList.length >= limit }"
    >
      <el-icon class="avatar-uploader-icon">
        <plus />
      </el-icon>
    </el-upload>
    <!-- 上传提示 -->
    <div v-if="showTip" class="el-upload__tip">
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

    <el-dialog v-model="dialogVisible" title="预览" width="800px" append-to-body>
      <img :src="dialogImageUrl" style="display: block; max-width: 100%; margin: 0 auto" />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import type { UploadFile, UploadRawFile, UploadUserFile } from 'element-plus';
import { compressAccurately } from 'image-conversion';
import modal from '@/plugins/modal';
import { propTypes } from '@/utils/propTypes';
import { globalHeaders } from '@/utils/request';

interface CommonUploadResponse {
  code: number;
  msg?: string;
  fileName?: string;
  url?: string;
}

interface ImageListItem extends UploadUserFile {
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
  // 上传附加表单数据，复杂值会序列化为 JSON 字符串。
  uploadExtraData: {
    type: Object as PropType<UploadExtraData>,
    default: undefined
  }
});

const emit = defineEmits(['update:modelValue']);
const number = ref(0);
const uploadList = ref<ImageListItem[]>([]);
const dialogImageUrl = ref('');
const dialogVisible = ref(false);

const baseUrl = import.meta.env.VITE_APP_BASE_API;
const uploadImgUrl = ref(`${baseUrl}/common/upload`);
const headers = computed(() => globalHeaders());

const fileList = ref<ImageListItem[]>([]);
const showTip = computed(() => props.isShowTip && (props.fileType || props.fileSize));

const imageUploadRef = ref<ElUploadInstance>();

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
      fileList.value = normalizeModelValue(val);
    } else {
      fileList.value = [];
      return [];
    }
  },
  { deep: true, immediate: true }
);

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
    modal.msgError(`文件格式不正确, 请上传${props.fileType.join('/')}图片格式文件!`);
    return false;
  }
  if (file.name.includes(',')) {
    modal.msgError('文件名不正确，不能包含英文逗号!');
    return false;
  }
  if (props.fileSize) {
    const isLt = file.size / 1024 / 1024 < props.fileSize;
    if (!isLt) {
      modal.msgError(`上传头像图片大小不能超过 ${props.fileSize} MB!`);
      return false;
    }
  }

  //压缩图片，开启压缩并且大于指定的压缩大小时才压缩
  if (props.compressSupport && file.size / 1024 > props.compressTargetSize) {
    modal.loading('正在上传图片，请稍候...');
    number.value++;
    return compressAccurately(file, props.compressTargetSize);
  } else {
    modal.loading('正在上传图片，请稍候...');
    number.value++;
  }
};

// 文件个数超出
const handleExceed = () => {
  modal.msgError(`上传文件数量不能超过 ${props.limit} 个!`);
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
      handleUploadFailure(file, `上传图片响应异常：${formatUploadErrorMessage(error)}`);
    }
  } else {
    handleUploadFailure(file, res.msg || '上传图片失败');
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
  return '未知响应解析错误';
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
  handleUploadFailure(file, '上传图片失败');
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
  const fileName = res.fileName || res.url;
  if (!fileName) {
    throw new Error('/common/upload 响应缺少 fileName/url');
  }
  return stripBaseUrl(fileName);
};

/**
 * 将后端图片路径转换为浏览器可预览地址。
 */
const toDisplayUrl = (path: string): string => {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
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
  if (url.startsWith(baseUrl)) {
    return url.slice(baseUrl.length);
  }
  return url;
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
</script>

<style lang="scss" scoped>
// .el-upload--picture-card 控制加号部分
:deep(.hide .el-upload--picture-card) {
  display: none;
}
</style>
