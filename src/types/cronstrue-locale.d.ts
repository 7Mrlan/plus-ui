declare module 'cronstrue/locales/zh_CN.js' {
  /** cronstrue locale 模块导出的中文语言包构造函数。 */
  type CronstrueLocaleConstructor = new () => unknown;

  /** 中文 locale 构造函数，运行时会显式注册到 cronstrue 的 locale registry。 */
  export const zh_CN: CronstrueLocaleConstructor;

  const localeModule: {
    zh_CN: CronstrueLocaleConstructor;
  };

  export default localeModule;
}
