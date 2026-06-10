import * as CryptoJSModule from 'crypto-js';

const CryptoJS = ('default' in CryptoJSModule ? CryptoJSModule.default : CryptoJSModule) as typeof CryptoJSModule;

/**
 * 生成用于 AES 密钥的 32 位加密随机字符串。
 */
const generateRandomString = (): string => {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
};

/**
 * 生成与后端加密请求头兼容的 AES 密钥。
 */
export const generateAesKey = (): CryptoJSModule.lib.WordArray => {
  return CryptoJS.enc.Utf8.parse(generateRandomString());
};

/**
 * 将 CryptoJS WordArray 编码为 base64 字符串。
 */
export const encryptBase64 = (str: CryptoJSModule.lib.WordArray): string => {
  return CryptoJS.enc.Base64.stringify(str);
};

/**
 * 将 base64 字符串解码为 CryptoJS WordArray。
 */
export const decryptBase64 = (str: string) => {
  return CryptoJS.enc.Base64.parse(str);
};

/**
 * 使用 AES ECB/PKCS7 加密请求载荷以匹配后端契约。
 */
export const encryptWithAes = (message: string, aesKey: CryptoJSModule.lib.WordArray): string => {
  const encrypted = CryptoJS.AES.encrypt(message, aesKey, {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.Pkcs7
  });
  return encrypted.toString();
};

/**
 * 解密后端返回的 AES ECB/PKCS7 响应载荷。
 */
export const decryptWithAes = (message: string, aesKey: CryptoJSModule.lib.WordArray): string => {
  const decrypted = CryptoJS.AES.decrypt(message, aesKey, {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.Pkcs7
  });
  return decrypted.toString(CryptoJS.enc.Utf8);
};
