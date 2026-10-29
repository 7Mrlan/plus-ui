/**
 * 导航链路上的超时约束。
 *
 * @remarks
 * 三个超时分别位于不同层，但必须保持 `chunk < watchdog < intent` 的顺序：
 *
 * 1. `routeComponentLoadTimeoutMs`：页面 chunk 动态 import 的第一道超时，让导航以失败结算；
 * 2. `routeNavigationWatchdogMs`：单航班导航锁的兜底看门狗，防止导航 Promise 永不落地时锁死整站导航；
 * 3. `navigationIntentTimeoutMs`：只撤销菜单/页签的视觉预反馈，必须晚于看门狗，否则用户最后一次点击的意图会被提前清掉。
 *
 * 集中在这里是为了避免三个文件各自写字面量后顺序被悄悄破坏。
 */

/** 页面 chunk 加载超时；导航会在该时间内以失败结算并允许重试。 */
export const routeComponentLoadTimeoutMs = 10000;

/** 单航班导航锁看门狗；超过该时间仍未结算就兜底解锁，保证后续点击不被永远丢弃。 */
export const routeNavigationWatchdogMs = 12000;

/** 导航意图视觉超时；只负责撤销预反馈，必须晚于导航锁看门狗。 */
export const navigationIntentTimeoutMs = 15000;
