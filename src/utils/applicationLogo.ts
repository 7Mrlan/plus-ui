import type { CSSProperties } from 'vue';
import type { ApplicationLogoColorStops, ApplicationLogoColors } from '@/api/sso/application/types';
import { getUploadDisplayBaseUrl, toUploadDisplayUrl } from './upload';

/** 应用 Logo 只依赖跨接口都存在的身份字段，避免页面使用不同的业务扩展字段。 */
export interface ApplicationLogoSource {
  /** 应用管理接口和用户应用接口共同使用的稳定主键。 */
  appId: string | number;
  /** 无真实图标时用于生成占位文字的应用名称。 */
  appName?: string | null;
  /** 后端上传后保存的图标路径，缺失时使用占位 Logo。 */
  appIcon?: string | null;
  /** 后端返回的四色数组；空数组表示使用系统默认，非空时按高光、主色、深色端和字标文字排序。 */
  appIconColors?: ApplicationLogoColors | null;
}

/** 应用 Logo 在不同密度布局中的受控尺寸。 */
export type ApplicationLogoSize = 'compact' | 'search' | 'standard' | 'switch';

/** 应用 Logo 及外层卡片共用的品牌色 CSS 变量。 */
export interface ApplicationLogoStyle extends CSSProperties {
  /** 应用身份主色，供 Logo 徽章和卡片强调状态共用。 */
  '--app-logo-color': string;
  /** Logo 渐变高光色。 */
  '--app-logo-highlight': string;
  /** Logo 渐变深色端。 */
  '--app-logo-deep': string;
  /** Logo 字标前景色，由四色配置的最后一项统一控制。 */
  '--app-logo-ink': string;
  /** Logo 主色的低透明度背景。 */
  '--app-logo-soft': string;
  /** Logo 主色的描边或焦点环颜色。 */
  '--app-logo-ring': string;
  /** Logo 立体投影颜色。 */
  '--app-logo-shadow': string;
}

/** 默认身份色池保留产品确认的七组，并以青碧和青柠色填补较大的色相间隔。 */
interface ApplicationLogoPalette {
  /** 渐变底色的中间色。 */
  color: string;
  /** 渐变顶部高光色。 */
  highlight: string;
  /** 渐变底部深色。 */
  deep: string;
}

/** 固定的应用身份色池；每组按高光、主色和深色端组成渐变。 */
const applicationLogoPalettes: ApplicationLogoPalette[] = [
  { highlight: '#75BAFF', color: '#2F8FF4', deep: '#1A70DD' },
  { highlight: '#759FFF', color: '#2F67F5', deep: '#1B1BDE' },
  { highlight: '#9875FF', color: '#772FF5', deep: '#3E1BDE' },
  { highlight: '#FF75E6', color: '#F52FD7', deep: '#DE1BB7' },
  { highlight: '#FF7575', color: '#F52F2F', deep: '#DE1B1B' },
  { highlight: '#FFC375', color: '#F5A92F', deep: '#DEA11B' },
  { highlight: '#75FFA8', color: '#2FF57B', deep: '#1BDE7F' },
  { highlight: '#66E7DD', color: '#0A7773', deep: '#04585C' },
  { highlight: '#B8E957', color: '#4D7F12', deep: '#355D0C' }
];

/** Element Plus 取色器共享的推荐色；用户仍可从取色面板选择列表之外的颜色。 */
export const applicationLogoPredefinedColors: string[] = Array.from(
  new Set([...applicationLogoPalettes.flatMap(palette => [palette.highlight, palette.color, palette.deep]), '#FFFFFF'])
);

/** 默认字标使用白色；自定义色由四色数组的最后一项控制。 */
const defaultApplicationLogoTextColor = '#FFFFFF';

/** 将固定十六进制品牌色转换为 rgba，供 CSS 变量表达透明层次。 */
const toRgba = (hexColor: string, alpha: number): string => {
  /** 十六进制颜色中的红色通道，用于生成对应透明度的 CSS 颜色。 */
  const red = Number.parseInt(hexColor.slice(1, 3), 16);
  /** 十六进制颜色中的绿色通道，用于生成对应透明度的 CSS 颜色。 */
  const green = Number.parseInt(hexColor.slice(3, 5), 16);
  /** 十六进制颜色中的蓝色通道，用于生成对应透明度的 CSS 颜色。 */
  const blue = Number.parseInt(hexColor.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
};

/**
 * 生成无图标应用的短文本标识。
 *
 * @remarks
 * 应用名称只决定可读文本，不参与颜色计算，避免名称修改造成应用身份色变化。
 */
export function getApplicationLogoText(app: ApplicationLogoSource): string {
  /** 优先使用应用名称，名称缺失时回退到稳定主键，保证占位 Logo 始终有文字。 */
  const name = app.appName?.trim() || String(app.appId).trim() || 'APP';
  /** 提取应用名称中的英文字母，用于生成紧凑的双字母占位标识。 */
  const asciiLetters = name.match(/[a-zA-Z]/g);
  if (asciiLetters && asciiLetters.length >= 2) {
    return asciiLetters.slice(0, 2).join('').toUpperCase();
  }
  return name.slice(0, 1).toUpperCase();
}

/** 获取 Logo 当前使用的四色值；缺少自定义数组时按身份种子返回默认值。 */
export function getApplicationLogoColors(
  identitySeed: string | number,
  appIconColors: ApplicationLogoColors | null | undefined
): ApplicationLogoColorStops {
  const customColors = normalizeApplicationLogoColors(appIconColors);
  if (customColors !== null) {
    return customColors;
  }

  /** 已有应用使用 appId，新建应用保存前使用名称作为稳定默认色索引。 */
  const seed = String(identitySeed);
  /** 将应用身份种子稳定映射到当前默认色池中的渐变组合。 */
  const colorIndex =
    Array.from(seed).reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 17) %
    applicationLogoPalettes.length;
  /** 默认渐变组合及白色字标，供色盘初值和共享 Logo 样式复用。 */
  const palette = applicationLogoPalettes[colorIndex];
  return [palette.highlight, palette.color, palette.deep, defaultApplicationLogoTextColor];
}

/** 将后端默认空数组归一为未自定义，非空响应必须符合当前四色契约。 */
export function normalizeApplicationLogoColors(
  appIconColors: ApplicationLogoColors | null | undefined
): ApplicationLogoColorStops | null {
  if (appIconColors === null || appIconColors === undefined) {
    return null;
  }
  if (!Array.isArray(appIconColors)) {
    throw new Error('应用 appIconColors 必须是颜色数组');
  }
  // 后端以空数组表示未配置，必须继续使用 appId 默认色而非中断列表渲染。
  if (appIconColors.length === 0) {
    return null;
  }
  // 非空数组是用户自定义值，需满足完整四色契约才能参与所有页面的统一渲染。
  if (appIconColors.length !== 4 || appIconColors.some(color => typeof color !== 'string' || !isHexColor(color))) {
    throw new Error('应用 appIconColors 必须是四项 #RRGGBB 颜色数组，实际长度为 ' + appIconColors.length);
  }
  return [appIconColors[0], appIconColors[1], appIconColors[2], appIconColors[3]];
}

/** 判断色值是否符合 API 要求的六位十六进制格式。 */
function isHexColor(color: string): boolean {
  return /^#[\da-fA-F]{6}$/.test(color);
}

/**
 * 按自定义四色数组或应用主键生成共享 Logo 的 CSS 变量。
 *
 * @remarks
 * 自定义数组中的三段渐变色和字标色在所有页面共用；未配置时保留原有 appId 默认渐变和半透明白字。
 */
export function getApplicationLogoStyle(app: ApplicationLogoSource): ApplicationLogoStyle {
  /** 空数组和 null 都是后端的未配置状态，必须沿用 appId 默认字色。 */
  const customColors = normalizeApplicationLogoColors(app.appIconColors);
  /** 解析出该应用在徽章、卡片强调态和占位字标中共享的实际四色。 */
  const colors = getApplicationLogoColors(app.appId, customColors);
  /** 未设置自定义数组时保留原视觉使用的轻微透明白字。 */
  const logoInk = customColors === null ? 'rgb(255 255 255 / 88%)' : colors[3];
  return {
    /** Logo 徽章的渐变中间色。 */
    '--app-logo-color': colors[1],
    /** Logo 徽章的渐变高光色。 */
    '--app-logo-highlight': colors[0],
    /** Logo 徽章的渐变深色端。 */
    '--app-logo-deep': colors[2],
    /** Logo 占位字标使用的前景色。 */
    '--app-logo-ink': logoInk,
    /** Logo 主色的低透明度背景变量。 */
    '--app-logo-soft': toRgba(colors[1], 0.12),
    /** Logo 主色的描边或焦点环变量。 */
    '--app-logo-ring': toRgba(colors[1], 0.24),
    /** Logo 立体投影使用的颜色变量。 */
    '--app-logo-shadow': toRgba(colors[2], 0.34)
  };
}

/** 将后端应用图标路径转换为可展示地址，空白路径不产生破损图片。 */
export function getApplicationIconDisplayUrl(appIcon: string | null | undefined): string | undefined {
  /** 去掉后端路径两侧空白，避免空白字符串被拼接成无效图片地址。 */
  const normalizedIcon = appIcon?.trim();
  if (!normalizedIcon) {
    return undefined;
  }
  return toUploadDisplayUrl(getUploadDisplayBaseUrl(), normalizedIcon);
}
