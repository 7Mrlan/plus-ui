import type { CSSProperties } from 'vue';
import { getUploadDisplayBaseUrl, toUploadDisplayUrl } from './upload';

/** 应用 Logo 只依赖跨接口都存在的身份字段，避免页面使用不同的业务扩展字段。 */
export interface ApplicationLogoSource {
  /** 应用管理接口和用户应用接口共同使用的稳定主键。 */
  appId: string | number;
  /** 无真实图标时用于生成占位文字的应用名称。 */
  appName?: string | null;
  /** 后端上传后保存的图标路径，缺失时使用占位 Logo。 */
  appIcon?: string | null;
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
  /** Logo 字标前景色，所有占位徽章统一使用白色。 */
  '--app-logo-ink': string;
  /** Logo 主色的低透明度背景。 */
  '--app-logo-soft': string;
  /** Logo 主色的描边或焦点环颜色。 */
  '--app-logo-ring': string;
  /** Logo 立体投影颜色。 */
  '--app-logo-shadow': string;
}

/** 参考图的高饱和蓝绿渐变组合，辅以少量珊瑚红区分应用，排除紫色、黄色和棕色。 */
interface ApplicationLogoPalette {
  /** 渐变底色的中间色。 */
  color: string;
  /** 渐变顶部高光色。 */
  highlight: string;
  /** 渐变底部深色。 */
  deep: string;
}

/** 固定的应用身份色池；每项按中间色、高光色和深色端组成统一渐变。 */
const applicationLogoPalettes: ApplicationLogoPalette[] = [
  { color: '#33d29d', highlight: '#7ae9c2', deep: '#14b57d' },
  { color: '#2f8ff4', highlight: '#75baff', deep: '#1a70dd' },
  { color: '#18c6d4', highlight: '#61e5ec', deep: '#00a9bc' },
  { color: '#0ea5a4', highlight: '#63ded5', deep: '#078b8a' },
  { color: '#356ae6', highlight: '#78a5ff', deep: '#1d4fd0' },
  { color: '#ff6b6b', highlight: '#ff9aa5', deep: '#e83c59' },
  { color: '#1bb56f', highlight: '#79e5aa', deep: '#129455' }
];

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

/**
 * 根据应用主键生成稳定的品牌色。
 *
 * @remarks
 * 只使用 appId，因为它是应用管理接口和用户应用接口共同的稳定身份键；AppKey、分类和名称都可能变更或缺失。
 */
export function getApplicationLogoStyle(app: ApplicationLogoSource): ApplicationLogoStyle {
  // 只按 appId 计算颜色，保证应用在不同接口和页面中保持同一视觉身份。
  const seed = String(app.appId);
  /** 将稳定应用主键映射到固定色池中的位置，保持不同页面的身份色一致。 */
  const colorIndex =
    Array.from(seed).reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 17) %
    applicationLogoPalettes.length;
  /** 当前应用选中的渐变色定义，供 Logo 的背景、文字和阴影变量共同使用。 */
  const palette = applicationLogoPalettes[colorIndex];
  // 字标固定为白色，颜色池通过渐变深色端和阴影增强亮色背景上的层次。
  return {
    /** Logo 徽章的渐变中间色。 */
    '--app-logo-color': palette.color,
    /** Logo 徽章的渐变高光色。 */
    '--app-logo-highlight': palette.highlight,
    /** Logo 徽章的渐变深色端。 */
    '--app-logo-deep': palette.deep,
    /** Logo 占位字标使用的前景色。 */
    '--app-logo-ink': 'rgb(255 255 255 / 88%)',
    /** Logo 主色的低透明度背景变量。 */
    '--app-logo-soft': toRgba(palette.color, 0.12),
    /** Logo 主色的描边或焦点环变量。 */
    '--app-logo-ring': toRgba(palette.color, 0.24),
    /** Logo 立体投影使用的颜色变量。 */
    '--app-logo-shadow': toRgba(palette.deep, 0.34)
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
