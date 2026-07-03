# Performance And Memory Investigation Guide

## Purpose

This guide is the current working method for plus-ui performance and memory investigations. The goal is to prove a real retained-memory or interaction problem before changing product code.

Do not optimize only because a browser task manager number looks large. Record an issue only when repeated measurements show retained growth, a stable long task source, or a heap snapshot retainer path that points to product code.

## Official Basis

- Chrome DevTools treats a growing live JS heap after GC as the main memory-leak signal and recommends comparing heap snapshots, allocation timelines, and retained paths.
- Chrome DevTools documents detached DOM as DOM nodes removed from the document but still retained by JavaScript references.
- Vue `KeepAlive` caches inactive component instances; route switches trigger `deactivated`, not normal unmount. A cached page is not a leak if closing the tab releases it.
- `ResizeObserver.disconnect()` releases observed targets and must run when a hidden or inactive component should no longer measure layout.
- Element Plus table `doLayout()` is for recalculating layout after visibility or layout changes; it should not run continuously for hidden cached pages.
- LCP and INP must be improved on the real UI. Do not replace the login UI with a static shell that changes behavior.

References:

- [Chrome heap snapshots](https://developer.chrome.com/docs/devtools/memory-problems/heap-snapshots)
- [Chrome memory problems](https://developer.chrome.com/docs/devtools/memory-problems/get-started)
- [Vue KeepAlive](https://vuejs.org/guide/built-ins/keep-alive.html)
- [MDN ResizeObserver.disconnect](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver/disconnect)
- [Element Plus Table](https://element-plus.org/en-US/component/table.html)
- [web.dev LCP](https://web.dev/articles/optimize-lcp)
- [web.dev INP](https://web.dev/articles/inp)

## Evidence Gates

Record a product memory issue only when at least one condition is true:

- Forced-GC live heap grows across repeated cycles and does not return after idle.
- DOM nodes or event listeners grow across repeated route cycles and do not return after closing tabs.
- Heap snapshot retained paths for detached nodes point to product code, such as global listeners, observers, timers, Vue effects, manual DOM removal, popper/teleport instances, or cached component state that should have been removed.
- Interaction traces show repeated long tasks tied to product code, such as router churn, table layout, text measurement, ResizeObserver callbacks, or warning/log floods.

Do not record these as leaks by themselves:

- First-time page open growth.
- `KeepAlive` pages retained while their tabs are still open.
- DevTools total heap that drops after idle or forced GC.
- Static language dictionaries or Vite source strings that do not grow with interactions.
- Chrome extension scripts, DevTools console retention, source maps, or Vite dev server source strings unless they retain product objects.

## Fast Reproduction Matrix

Run the same scenario in three environments before deciding:

- Normal user Chrome: reproduces the user's experience and extension/profile state.
- Clean Chrome/CDP: no extensions, fresh profile, `--js-flags=--expose-gc`, `--enable-precise-memory-info`.
- Production-like build or preview when the suspect is Vite dev source maps, HMR, or dependency pre-bundling.

For plus-ui, the standard route churn path is:

- `/index`
- `/system/user`
- `/system/role`
- `/system/post`
- `/system/config`
- `/system/menu`
- `/system/dict`
- `/system/dept`
- close current tab
- close all non-affix tabs

For user/role diagnosis, click real menu or TagsView anchors instead of assigning `location.href`. This keeps Vue Router, TagsView, keep-alive, Element Plus, and HYN components on the same path the user experiences.

## What Worked In This Investigation

The main improvement came from reducing route churn pressure and proving release after tab close:

- Coalesced high-frequency router navigation so rapid menu clicking does not stack many unresolved `router.push` calls.
- Deduplicated development cache warnings so repeated route churn does not flood console formatting and retained console objects.
- Verified user/role pages release after TagsView close-all: DOM and JS heap returned close to dashboard baseline.
- Kept login correctness ahead of LCP experiments: the real login component remains responsible for image readiness, and the initial loader has a hidden-document fallback so background test tabs are not blocked by paused `requestAnimationFrame`.
- Replaced the 5.34 MB login hero PNG with a 136.56 KB WebP while keeping the original component flow and image preload contract.
- Used clean Chrome/CDP forced-GC sampling to separate product retention from normal Chrome profile, extension, source-map, and Vite dev overhead.

Current evidence from `.codex/tmp/perf-investigation/`:

- Agent-browser current branch, 120 user/role clicks: JS heap stayed around 52.6-57.5 MB, DOM stayed around 2459 on user and 2318 on role.
- Agent-browser close-all: `/system/user` DOM 2459 and JS heap about 56.8 MB returned to `/index` DOM 885 and JS heap about 33.2 MB.
- Clean Google Chrome/CDP, 160 user/role clicks with forced GC at samples: `/index` started at DOM 853 and CDP used heap 15.5 MB; after close-all it returned to DOM 871 and CDP used heap 20.4 MB.
- Playwright clean Chrome against `http://localhost:5173`, 200 user/role clicks: after churn JS heap was 39.58 MB, DOM nodes 8230, listeners 3037; after close-all JS heap returned to 21.37 MB, DOM nodes 1850, listeners 528, with zero detached heap-snapshot nodes.
- Playwright clean Chrome against `http://localhost:5173`, 400 user/role clicks: after churn JS heap was 39.19 MB, DOM nodes 8230, listeners 3037; after close-all JS heap returned to 20.75 MB, DOM nodes 1849, listeners 528, with zero detached heap-snapshot nodes.
- User manual Chrome supplement after fixes: aggressive clicking peaks around 278 MB, then returns to about 157 MB idle and about 161 MB after close-all, far below the earlier 400-500 MB and extreme 1 TB behavior.

Interpretation: current evidence supports a real improvement in release behavior. User/role pages still grow while cached tabs are open, but close-all releases the DOM, listeners, and detached nodes. The remaining idle baseline is not enough to justify another code change without retained-path proof.

## Hidden-Tab Loader Lesson

Headless and background browser sessions can pause or delay `requestAnimationFrame`. A loader cleanup that waits for two RAF ticks can therefore stay on screen in hidden sessions and swallow clicks with a fixed high-z-index overlay.

Use this rule for loader and navigation feedback code:

- If `document.visibilityState !== 'visible'`, use a zero-delay timer fallback instead of waiting for RAF.
- Keep the RAF path for visible tabs so users still get a paint boundary before the loader disappears.
- Verify both visible browser sessions and hidden automation sessions because they exercise different browser scheduling behavior.

## Detached DOM Checklist

When DevTools shows many detached nodes:

1. Open the suspected pages, then close their tabs through TagsView.
2. Force GC twice with a short idle delay.
3. Take a heap snapshot and filter by `Detached`.
4. Inspect retained paths, not just node counts.
5. Classify the retainer:
   - `KeepAlive` while the tab is open: normal cache cost.
   - Closed tab still retained by listener, observer, timer, Vue effect, or store: product leak.
   - Element Plus popper/teleport retained after dialog/menu close: component lifecycle issue.
   - Chrome extension, DevTools console, source map, Vite module string: environment or dev-tool overhead.
   - Static i18n messages: baseline heap, not a leak unless it grows with language switching.
6. Only then change code.

## Common Fix Patterns

Use these only after evidence points to the component:

- Router churn: merge rapid navigation and only execute the latest queued target after the active navigation settles.
- Warnings/logs: dedupe repeated dev warnings; do not log large route, row, DOM, or response objects in hot paths.
- KeepAlive pages: move background work to `onActivated` and stop it in `onDeactivated`; keep `onBeforeUnmount` for final cleanup.
- ResizeObserver: bind when visible or active, and call `disconnect()` on close, deactivate, and unmount.
- Timers and RAF: store ids, cancel on deactivate and unmount, and guard async callbacks with an active generation.
- HYN table layout: call `doLayout()` only when visible and dimensions changed; cancel queued layout when hidden.
- Teleport/popper: ensure menus, dropdowns, dialogs, and table poppers close and release on tab close or route leave.
- i18n: optimize only if heap snapshots show i18n composer/messages/effects growing with language switches.

## JS Heap And DevTools Numbers

Large values in Chrome's UI are not automatically product leaks.

In Vite dev mode, heap snapshots can include source strings, inline source maps, Vite client code, dependency pre-bundles, and Chrome extension scripts. These can make the JS heap look high even when product DOM and Vue component trees are releasable.

The useful questions are:

- Does forced-GC live heap keep rising after the same route cycle?
- Does close-all return DOM nodes and listeners near the dashboard baseline?
- Do detached nodes have retained paths into product code?
- Does a clean Chrome profile reproduce the same retained heap?
- Does a production-like build still reproduce it?

If the answer is no, document the observation and avoid speculative optimization.

## LCP And INP Rules

Login LCP must be measured on the real login component. Do not use a static half-rendered login shell that can show a left image with a blank right panel.

For INP, use real clicks and trace long tasks:

- Menu click to user and role pages.
- TagsView close and close-all.
- Dialog open and close for role/user assignment.
- HYN table first render and repeated layout.

Only change code when the trace shows a repeatable source. In the current `http://localhost:5173` run, 100 real user/role clicks had Event Timing P95 of 64 ms and max of 176 ms, which is below the 200 ms good threshold. One early 628 ms long task appeared during route warm-up, but it was not a stable click-response bottleneck; do not optimize further until a trace attributes repeated long tasks to product code.

For LCP, separate browser cold-start cost from page cost. A fresh Chrome process can report a 4.6-5.2 s login LCP because browser startup, module evaluation, and network-stack warm-up dominate the first navigation. In the same Chrome process, repeated login navigations in the current production build show `responseEnd` around 5 ms and LCP around 584-640 ms. Treat the cold-process number as a lab-harness artifact unless a user's already-open browser reproduces it.

## Minimal Test Commands

Use the smallest relevant validation after product changes:

```powershell
corepack pnpm@10.0.0 exec vue-tsc --noEmit
corepack pnpm@10.0.0 lint
corepack pnpm@10.0.0 build:dev
```

Run `corepack pnpm@10.0.0 i18n:audit` if language files or user-visible text changed.

## Temporary Evidence Files

Working evidence lives in `.codex/tmp/perf-investigation/`:

- `context-lock.md`: current facts and decisions that must survive context compaction.
- `test-runs.md`: manual and automated run summaries.
- `results/*.json`: raw metrics.
- `screens/*`: visual checkpoints.
- `scripts/*.mjs`: local diagnostic scripts.

Do not commit these temporary files unless the user explicitly asks for the raw investigation artifacts.
