import { JSEncrypt } from 'jsencrypt';

// 密钥对生成 http://web.chacuo.net/netrsakeypair

const publicKey = import.meta.env.VITE_APP_RSA_PUBLIC_KEY;

// 客户端私钥仅用于兼容现有加密响应流程。
const privateKey = import.meta.env.VITE_APP_RSA_PRIVATE_KEY;

/**
 * 使用已配置的 RSA 公钥加密文本。
 */
export const encrypt = (txt: string) => {
  const encryptor = new JSEncrypt();
  encryptor.setPublicKey(publicKey); // 设置公钥
  return encryptor.encrypt(txt); // 对数据进行加密
};

/**
 * 使用已配置的 RSA 私钥解密后端加密响应文本。
 */
export const decrypt = (txt: string) => {
  const encryptor = new JSEncrypt();
  encryptor.setPrivateKey(privateKey); // 设置私钥
  return encryptor.decrypt(txt); // 对数据进行解密
};
