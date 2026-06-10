/**
 * 应用主题主色和派生的 Element Plus 主题变量。
 */
export const handleThemeStyle = (theme: string) => {
  document.documentElement.style.setProperty('--el-color-primary', theme);
  document.documentElement.style.setProperty('--app-accent-strong', theme);
  document.documentElement.style.setProperty('--app-accent-hover', getLightColor(theme, 0.12));
  document.documentElement.style.setProperty('--app-accent-active', getDarkColor(theme, 0.2));
  document.documentElement.style.setProperty('--app-accent-soft', hexToRgba(theme, 0.1));
  document.documentElement.style.setProperty('--app-accent-subtle', hexToRgba(theme, 0.06));
  document.documentElement.style.setProperty('--app-accent-border', hexToRgba(theme, 0.18));
  for (let i = 1; i <= 9; i++) {
    document.documentElement.style.setProperty(`--el-color-primary-light-${i}`, `${getLightColor(theme, i / 10)}`);
  }
  for (let i = 1; i <= 9; i++) {
    document.documentElement.style.setProperty(`--el-color-primary-dark-${i}`, `${getDarkColor(theme, i / 10)}`);
  }
};

/**
 * 将十六进制颜色转换为 RGB 通道字符串。
 */
export const hexToRgb = (str: string): string[] => {
  str = str.replace('#', '');
  const hexs = str.match(/../g);
  for (let i = 0; i < 3; i++) {
    if (hexs) {
      hexs[i] = String(parseInt(hexs[i], 16));
    }
  }
  return hexs ? hexs : [];
};

/**
 * 将 RGB 通道字符串转换为十六进制颜色。
 */
export const rgbToHex = (r: string, g: string, b: string) => {
  const hexs = [Number(r).toString(16), Number(g).toString(16), Number(b).toString(16)];
  for (let i = 0; i < 3; i++) {
    if (hexs[i].length == 1) {
      hexs[i] = `0${hexs[i]}`;
    }
  }
  return `#${hexs.join('')}`;
};

/**
 * 将十六进制颜色按指定透明度转换为 rgba() 字符串。
 */
export const hexToRgba = (color: string, opacity: number) => {
  const rgb = hexToRgb(color);
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${opacity})`;
};

/**
 * 通过将每个 RGB 通道向白色插值来调亮十六进制颜色。
 */
export const getLightColor = (color: string, level: number) => {
  const rgb = hexToRgb(color);
  for (let i = 0; i < 3; i++) {
    const s = (255 - Number(rgb[i])) * level + Number(rgb[i]);
    rgb[i] = String(Math.floor(s));
  }
  return rgbToHex(rgb[0], rgb[1], rgb[2]);
};

/**
 * 通过将每个 RGB 通道向黑色缩放来调暗十六进制颜色。
 */
export const getDarkColor = (color: string, level: number) => {
  const rgb = hexToRgb(color);
  for (let i = 0; i < 3; i++) {
    rgb[i] = String(Math.floor(Number(rgb[i]) * (1 - level)));
  }
  return rgbToHex(rgb[0], rgb[1], rgb[2]);
};
