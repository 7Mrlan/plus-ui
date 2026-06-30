import { t } from '@/utils/i18n';

/** 请求层通用错误码文案，未匹配状态码时使用 default 兜底提示。 */
export const errorCode: Record<string, string> = {
  get '401'() {
    return t('errorCode.unauthorized');
  },
  get '403'() {
    return t('errorCode.forbidden');
  },
  get '404'() {
    return t('errorCode.notFound');
  },
  get default() {
    return t('errorCode.default');
  }
};
export default errorCode;
