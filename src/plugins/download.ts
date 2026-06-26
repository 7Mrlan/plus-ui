import type { LoadingInstance } from 'element-plus';
import axiosModule from 'axios';
import errorCode from '@/utils/errorCode';
import { assertApiResult } from '@/utils/api-response';
import { extractErrorMessage, globalHeaders } from '@/utils/request';
import { blobValidate } from '@/utils/platform';
import { saveBlob } from '@/utils/save';

const axios = axiosModule as any;
const baseURL = import.meta.env.VITE_APP_BASE_API;
let downloadLoadingInstance: LoadingInstance | undefined;
export default {
  /**
   * 从相对 API 根路径的后端地址下载生成的 zip 文件。
   */
  async zip(url: string, name: string) {
    url = baseURL + url;
    downloadLoadingInstance = ElLoading.service({
      text: '正在下载数据，请稍候',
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
      ElMessage.error(errMsg || '下载文件出现错误，请联系管理员！');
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
