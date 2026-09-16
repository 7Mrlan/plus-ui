<template>
  <div class="profile-avatar-editor">
    <button
      type="button"
      class="profile-avatar-button"
      :aria-label="t('app.profile.avatarUploadTitle')"
      @click="editCropper"
    >
      <img :src="options.img" :alt="t('app.profile.avatarAlt')" />
      <span class="profile-avatar-button__overlay">
        <Camera :size="18" />
        <span>{{ t('app.profile.avatarUploadTitle') }}</span>
      </span>
    </button>

    <el-dialog
      v-model="open"
      :title="t('app.profile.avatarTitle')"
      width="820px"
      append-to-body
      class="profile-avatar-dialog"
      @opened="modalOpened"
      @close="closeDialog"
    >
      <div class="avatar-cropper-layout">
        <section class="avatar-cropper-panel">
          <vue-cropper
            v-if="visible"
            ref="cropper"
            :img="options.img"
            :info="true"
            :auto-crop="options.autoCrop"
            :auto-crop-width="options.autoCropWidth"
            :auto-crop-height="options.autoCropHeight"
            :fixed-box="options.fixedBox"
            :output-type="options.outputType"
            @real-time="realTime"
          />
        </section>
        <section class="avatar-preview-panel" :aria-label="t('app.profile.avatarPreview')">
          <div class="avatar-upload-preview">
            <img v-if="options.previews.url" :src="options.previews.url" :style="options.previews.img" alt="" />
            <img v-else :src="options.img" alt="" />
          </div>
          <p>{{ t('app.profile.avatarPreview') }}</p>
        </section>
      </div>

      <template #footer>
        <div class="avatar-dialog-footer">
          <el-upload action="#" :http-request="requestUpload" :show-file-list="false" :before-upload="beforeUpload">
            <el-button>
              {{ t('app.profile.avatarSelect') }}
              <el-icon class="el-icon--right">
                <Upload />
              </el-icon>
            </el-button>
          </el-upload>
          <div class="avatar-tool-group">
            <el-button circle :aria-label="t('app.profile.avatarZoomIn')" @click="changeScale(1)">
              <Plus />
            </el-button>
            <el-button circle :aria-label="t('app.profile.avatarZoomOut')" @click="changeScale(-1)">
              <Minus />
            </el-button>
            <el-button circle :aria-label="t('app.profile.avatarRotateLeft')" @click="rotateLeft">
              <RefreshCcw />
            </el-button>
            <el-button circle :aria-label="t('app.profile.avatarRotateRight')" @click="rotateRight">
              <RefreshCw />
            </el-button>
          </div>
          <el-button
            type="primary"
            class="avatar-submit-button"
            :loading="uploading"
            :disabled="uploading"
            @click="uploadImg"
          >
            {{ t('app.profile.avatarSubmit') }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import 'vue-cropper/dist/index.css';
import type { UploadRawFile } from 'element-plus';
import { Camera, Minus, Plus, RefreshCcw, RefreshCw, Upload } from '@lucide/vue';
import { VueCropper } from 'vue-cropper';
import { uploadAvatar } from '@/api/system/user';
import modal from '@/plugins/modal';
import { useUserStore } from '@/store/modules/user';
import { useAppI18n } from '@/utils/i18n';
import { toUploadResourceDisplayUrl } from '@/utils/upload';

/** 裁剪器实时预览数据，字段结构由 `vue-cropper` 回调提供。 */
interface CropperPreview {
  url?: string;
  img?: Record<string, string>;
}

/** 页面实际使用的 `vue-cropper` 实例方法集合。 */
interface CropperInstance {
  rotateLeft: () => void;
  rotateRight: () => void;
  changeScale: (num: number) => void;
  getCropBlob: (callback: (data: Blob) => void) => void;
}

/**
 * 头像裁剪器配置。
 *
 * @remarks
 * `img` 可以是后端头像地址或本地 FileReader dataURL；上传时只提交裁剪后的 Blob。
 */
interface AvatarCropperOptions {
  /** 裁剪图片的地址。 */
  img: string;
  /** 是否默认生成截图框。 */
  autoCrop: boolean;
  /** 默认生成截图框宽度。 */
  autoCropWidth: number;
  /** 默认生成截图框高度。 */
  autoCropHeight: number;
  /** 固定截图框大小，不允许拖动改变尺寸。 */
  fixedBox: boolean;
  /** 当前选择的文件名，用于提交给后端。 */
  fileName: string;
  /** 裁剪器实时预览数据。 */
  previews: CropperPreview;
  /** 后端头像输出格式。 */
  outputType: string;
}

const userStore = useUserStore();
const { t } = useAppI18n();
const open = ref(false);
const visible = ref(false);
const uploading = ref(false);
const cropper = ref<CropperInstance>();
// 头像裁剪流程的唯一状态源，弹窗预览、裁剪器和上传请求都从这里读取当前图片。
const options = reactive<AvatarCropperOptions>({
  img: toUploadResourceDisplayUrl(userStore.avatar),
  autoCrop: true,
  autoCropWidth: 200,
  autoCropHeight: 200,
  fixedBox: true,
  outputType: 'png',
  fileName: '',
  previews: {}
});

watch(
  () => userStore.avatar,
  value => {
    if (!open.value) {
      options.img = toUploadResourceDisplayUrl(value);
    }
  }
);

/** 打开头像裁剪弹窗。 */
const editCropper = (): void => {
  options.img = toUploadResourceDisplayUrl(userStore.avatar);
  options.fileName = '';
  options.previews = {};
  visible.value = false;
  open.value = true;
};

/** 弹窗完成过渡后再挂载裁剪器，避免裁剪器读取到错误容器尺寸。 */
const modalOpened = (): void => {
  options.img = toUploadResourceDisplayUrl(options.img || userStore.avatar);
  visible.value = true;
};

/** 覆盖 Element Plus 默认上传行为，文件内容由裁剪器流程接管。 */
const requestUpload = (): XMLHttpRequest => new XMLHttpRequest();

/** 向左旋转当前裁剪图片。 */
const rotateLeft = (): void => {
  cropper.value?.rotateLeft();
};

/** 向右旋转当前裁剪图片。 */
const rotateRight = (): void => {
  cropper.value?.rotateRight();
};

/** 按给定倍数缩放当前裁剪图片。 */
const changeScale = (num: number): void => {
  cropper.value?.changeScale(num);
};

/** 校验并读取用户选择的头像图片。 */
const beforeUpload = (file: UploadRawFile): boolean | void => {
  if (!file.type.startsWith('image/')) {
    modal.msgError(t('app.profile.avatarInvalidType'));
    return false;
  }
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = () => {
    options.img = typeof reader.result === 'string' ? reader.result : '';
    options.fileName = file.name;
  };
};

/** 获取当前裁剪结果，上传前必须保证裁剪器已经完成初始化。 */
const getCroppedAvatarBlob = (): Promise<Blob> => {
  const cropperInstance = cropper.value;
  if (!cropperInstance) {
    return Promise.reject(new Error('Avatar cropper is not initialized; cannot upload avatar.'));
  }
  return new Promise(resolve => {
    // vue-cropper 使用回调返回 Blob，包装成 Promise 便于上传流程顺序 await。
    cropperInstance.getCropBlob((data: Blob) => {
      resolve(data);
    });
  });
};

/** 上传裁剪后的头像并同步全局头像状态。 */
const uploadCroppedAvatar = async (data: Blob): Promise<void> => {
  const formData = new FormData();
  // 后端头像上传字段名固定为 avatarfile，不能复用通用上传组件的 file 字段。
  formData.append('avatarfile', data, options.fileName || 'avatar.png');
  const res = await uploadAvatar(formData);
  const avatarUrl = res.data.url;
  if (!avatarUrl) {
    throw new Error('/system/user/profile/avatar 响应 data 缺少 url');
  }
  const displayUrl = toUploadResourceDisplayUrl(avatarUrl);
  // 同步全局用户头像后，导航栏和个人中心头像会一起刷新。
  options.img = displayUrl;
  userStore.setAvatar(displayUrl);
  open.value = false;
  visible.value = false;
  options.previews = {};
  modal.msgSuccess(t('app.profile.profileUpdated'));
};

/** 上传当前裁剪图片。 */
const uploadImg = async (): Promise<void> => {
  if (uploading.value) {
    return;
  }
  uploading.value = true;
  try {
    // 无论裁剪或上传是否失败，都要释放 uploading，否则弹窗会永久阻止用户再次提交。
    const data = await getCroppedAvatarBlob();
    await uploadCroppedAvatar(data);
  } finally {
    uploading.value = false;
  }
};

/** 接收裁剪器实时预览结果。 */
const realTime = (data: CropperPreview): void => {
  options.previews = data;
};

/** 关闭头像裁剪弹窗并恢复头像预览。 */
const closeDialog = (): void => {
  options.img = toUploadResourceDisplayUrl(userStore.avatar);
  options.previews = {};
  visible.value = false;
  uploading.value = false;
};
</script>

<style lang="scss" scoped>
.profile-avatar-editor {
  display: inline-block;
}

.profile-avatar-button {
  position: relative;
  display: block;
  width: 128px;
  height: 128px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
}

.profile-avatar-button > img {
  width: 128px;
  height: 128px;
  object-fit: cover;
  border: 4px solid #ffffff;
  border-radius: inherit;
  box-shadow:
    0 18px 34px rgba(15, 23, 42, 0.16),
    0 0 0 1px rgba(148, 163, 184, 0.22);
}

.profile-avatar-button__overlay {
  position: absolute;
  inset: 4px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 5px;
  border-radius: inherit;
  background: rgba(15, 23, 42, 0.58);
  color: #ffffff;
  font-size: 12px;
  font-weight: 650;
  opacity: 0;
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.profile-avatar-button:hover .profile-avatar-button__overlay,
.profile-avatar-button:focus-visible .profile-avatar-button__overlay {
  opacity: 1;
}

.profile-avatar-button:focus-visible {
  outline: 3px solid rgba(37, 99, 235, 0.42);
  outline-offset: 5px;
}

.avatar-cropper-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 240px;
  gap: 18px;
}

.avatar-cropper-panel,
.avatar-preview-panel {
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 18px;
  background: #f8fafc;
}

.avatar-cropper-panel {
  height: 360px;
  overflow: hidden;
}

.avatar-preview-panel {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 14px;
  min-height: 260px;
}

.avatar-preview-panel p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.avatar-upload-preview {
  width: 172px;
  height: 172px;
  border: 6px solid #ffffff;
  border-radius: 999px;
  box-shadow: 0 18px 34px rgba(15, 23, 42, 0.14);
  overflow: hidden;
}

.avatar-upload-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-dialog-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.avatar-tool-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.avatar-tool-group :deep(.el-button + .el-button) {
  margin-left: 0;
}

.avatar-submit-button {
  min-width: 92px;
}

@media (prefers-reduced-motion: reduce) {
  .profile-avatar-button__overlay {
    transition: none;
  }
}

@media (max-width: 768px) {
  .avatar-cropper-layout {
    grid-template-columns: 1fr;
  }

  .avatar-cropper-panel {
    height: 300px;
  }

  .avatar-dialog-footer {
    align-items: stretch;
    flex-direction: column;
  }

  .avatar-tool-group {
    justify-content: center;
  }
}
</style>
