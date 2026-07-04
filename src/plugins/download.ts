import type { LoadingInstance } from 'element-plus';
import axiosModule from 'axios';
import errorCode from '@/utils/errorCode';
import { assertApiResult } from '@/utils/api-response';
import { t } from '@/utils/i18n';
import { extractErrorMessage, globalHeaders } from '@/utils/request';
import { blobValidate } from '@/utils/platform';
import { saveBlob } from '@/utils/save';

const axios = axiosModule as any;
const baseURL = import.meta.env.VITE_APP_BASE_API;
/** 下载 zip 时的全局 loading 实例，必须在成功、业务错误和网络异常三条路径都关闭。 */
let downloadLoadingInstance: LoadingInstance | undefined;
export default {
  /**
   * 从相对 API 根路径的后端地址下载生成的 zip 文件。
   */
  async zip(url: string, name: string) {
    url = baseURL + url;
    downloadLoadingInstance = ElLoading.service({
      text: t('app.request.downloadLoading'),
      background: 'rgba(0, 0, 0, 0.7)'
    });
    try {
      const res = await axios({
        method: 'get',
        url: url,
        responseType: 'blob',
        headers: globalHeaders()
      });
      const isBlob = blobValidate(res.data);
      if (isBlob) {
        const blob = new Blob([res.data], { type: 'application/zip' });
        saveBlob(blob, name);
      } else {
        await this.printErrMsg(res.data);
      }
      downloadLoadingInstance?.close();
    } catch (r) {
      console.error(r);
      const errMsg = await extractErrorMessage(r);
      ElMessage.error(errMsg || t('app.request.downloadError'));
      downloadLoadingInstance?.close();
    }
  },
  async printErrMsg(data: any) {
    const resText = await data.text();
    const rspObj = assertApiResult<unknown>(JSON.parse(resText), {
      method: 'GET',
      url: 'download zip'
    });
    const errMsg = rspObj.msg || errorCode[String(rspObj.code)] || errorCode['default'];
    ElMessage.error(errMsg);
  }
};
