<template>
  <main class="backend-error-page" aria-labelledby="backendErrorTitle">
    <section class="backend-error-panel">
      <header class="backend-error-header">
        <div class="backend-error-visual" aria-hidden="true">
          <span class="visual-orbit visual-orbit--outer"></span>
          <span class="visual-orbit visual-orbit--inner"></span>
          <span class="visual-core">!</span>
        </div>

        <div class="backend-error-title">
          <p class="backend-error-eyebrow">System Message</p>
          <h1 id="backendErrorTitle">错误提示</h1>
        </div>
      </header>

      <div class="backend-error-message" aria-label="后端错误信息">
        {{ errorMessage }}
      </div>
    </section>
  </main>
</template>

<script setup name="Error" lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

const errorMessage = computed<string>(() => {
  const queryMessage = route.query.msg;
  if (typeof queryMessage === 'string') {
    return queryMessage;
  }
  if (Array.isArray(queryMessage)) {
    return queryMessage.filter((item): item is string => typeof item === 'string').join('\n');
  }
  return '';
});
</script>

<style lang="scss" scoped>
.backend-error-page {
  --error-bg: #f5f5f7;
  --error-surface: rgb(255 255 255 / 78%);
  --error-surface-strong: rgb(255 255 255 / 92%);
  --error-line: rgb(17 24 39 / 9%);
  --error-ink: #111827;
  --error-accent: #007aff;
  --error-danger: #ff3b30;

  display: grid;
  min-height: 100vh;
  padding: clamp(14px, 3vw, 42px);
  place-items: center;
  overflow: auto;
  background:
    radial-gradient(circle at 50% -10%, rgb(255 255 255 / 92%) 0, transparent 34%),
    radial-gradient(circle at 18% 20%, rgb(0 122 255 / 14%) 0, transparent 28%),
    radial-gradient(circle at 82% 18%, rgb(255 59 48 / 10%) 0, transparent 24%),
    linear-gradient(180deg, #ffffff 0%, var(--error-bg) 48%, #eceff4 100%);
  color: var(--error-ink);
  font-family:
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
}

.backend-error-panel {
  position: relative;
  display: grid;
  width: min(1240px, 100%);
  height: min(760px, calc(100vh - clamp(28px, 6vw, 84px)));
  min-height: min(560px, calc(100vh - 28px));
  grid-template-rows: auto minmax(0, 1fr);
  gap: clamp(18px, 3vw, 28px);
  align-items: stretch;
  padding: clamp(24px, 3.6vw, 46px);
  overflow: hidden;
  border: 1px solid var(--error-line);
  border-radius: 28px;
  background:
    linear-gradient(180deg, var(--error-surface-strong), var(--error-surface)),
    linear-gradient(135deg, rgb(255 255 255 / 64%), rgb(255 255 255 / 20%));
  box-shadow:
    0 28px 72px rgb(15 23 42 / 12%),
    0 1px 0 rgb(255 255 255 / 86%) inset;
  backdrop-filter: blur(22px);

  &::before {
    position: absolute;
    inset: 0;
    pointer-events: none;
    content: '';
    background:
      linear-gradient(90deg, rgb(255 255 255 / 72%), transparent 34%, rgb(255 255 255 / 44%)),
      repeating-linear-gradient(90deg, rgb(17 24 39 / 2%) 0 1px, transparent 1px 108px);
    mask-image: linear-gradient(180deg, #000 0%, transparent 72%);
  }

  &::after {
    position: absolute;
    right: -18%;
    bottom: -34%;
    width: min(560px, 58vw);
    aspect-ratio: 1;
    pointer-events: none;
    content: '';
    background: radial-gradient(circle, rgb(0 122 255 / 12%) 0, transparent 66%);
  }
}

.backend-error-header,
.backend-error-message {
  position: relative;
  z-index: 1;
}

.backend-error-header {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 12px;
}

.backend-error-visual {
  position: relative;
  flex: 0 0 auto;
  display: grid;
  width: 48px;
  aspect-ratio: 1;
  place-items: center;
}

.visual-orbit,
.visual-core {
  position: absolute;
  border-radius: 50%;
}

.visual-orbit--outer {
  inset: 0;
  border: 1px solid rgb(0 122 255 / 18%);
  background:
    radial-gradient(circle at 32% 24%, rgb(255 255 255 / 92%) 0 18%, transparent 19%),
    conic-gradient(from 160deg, rgb(0 122 255 / 0%), rgb(0 122 255 / 20%), rgb(255 59 48 / 16%), rgb(0 122 255 / 0%));
  box-shadow:
    0 8px 18px rgb(0 122 255 / 12%),
    0 1px 0 rgb(255 255 255 / 86%) inset;
  animation: error-orbit 9s linear infinite;
}

.visual-orbit--inner {
  inset: 22%;
  border: 1px solid rgb(255 255 255 / 76%);
  background:
    radial-gradient(circle at 35% 25%, rgb(255 255 255 / 95%) 0, rgb(255 255 255 / 72%) 30%, rgb(255 255 255 / 20%) 72%),
    linear-gradient(135deg, rgb(0 122 255 / 18%), rgb(255 59 48 / 12%));
  box-shadow:
    0 6px 14px rgb(15 23 42 / 10%),
    0 0 0 3px rgb(255 255 255 / 24%);
}

.visual-core {
  display: grid;
  width: 22px;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 74%);
  background:
    linear-gradient(180deg, rgb(255 255 255 / 96%), rgb(255 255 255 / 78%)),
    linear-gradient(135deg, rgb(255 59 48 / 18%), rgb(0 122 255 / 16%));
  box-shadow:
    0 5px 12px rgb(15 23 42 / 12%),
    0 0 0 3px rgb(255 255 255 / 30%);
  color: var(--error-danger);
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
}

.backend-error-title {
  min-width: 0;
}

.backend-error-eyebrow {
  margin: 0 0 4px;
  color: var(--error-accent);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 14px;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: var(--error-ink);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 30px;
}

.backend-error-message {
  width: 100%;
  min-height: 0;
  padding: clamp(18px, 2.4vw, 28px);
  overflow: auto;
  border: 1px solid var(--error-line);
  border-radius: 18px;
  background:
    linear-gradient(180deg, rgb(255 255 255 / 78%), rgb(255 255 255 / 58%)),
    var(--app-surface-bg);
  box-shadow:
    0 1px 0 rgb(255 255 255 / 90%) inset,
    0 12px 30px rgb(15 23 42 / 6%);
  color: var(--error-ink);
  font-family:
    ui-monospace,
    SFMono-Regular,
    Menlo,
    Consolas,
    'Microsoft YaHei',
    monospace;
  font-size: 14px;
  line-height: 1.82;
  scrollbar-width: thin;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: break-word;
}

@keyframes error-orbit {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

:global(html.dark) .backend-error-page {
  --error-bg: #060b16;
  --error-surface: rgb(15 23 42 / 66%);
  --error-surface-strong: rgb(17 24 39 / 82%);
  --error-line: rgb(148 163 184 / 18%);
  --error-ink: #f8fafc;
  --error-accent: #0a84ff;
  --error-danger: #ff6961;

  background:
    radial-gradient(circle at 50% -10%, rgb(52 113 247 / 20%) 0, transparent 34%),
    radial-gradient(circle at 18% 20%, rgb(10 132 255 / 16%) 0, transparent 28%),
    radial-gradient(circle at 82% 18%, rgb(255 105 97 / 12%) 0, transparent 24%),
    linear-gradient(180deg, #111827 0%, var(--error-bg) 52%, #030712 100%);
}

:global(html.dark) .backend-error-panel {
  box-shadow:
    0 30px 80px rgb(0 0 0 / 32%),
    0 1px 0 rgb(255 255 255 / 8%) inset;
}

:global(html.dark) .backend-error-message {
  background:
    linear-gradient(180deg, rgb(15 23 42 / 72%), rgb(15 23 42 / 54%)),
    var(--app-surface-bg);
  box-shadow:
    0 1px 0 rgb(255 255 255 / 8%) inset,
    0 12px 30px rgb(0 0 0 / 18%);
}

@media (max-width: 860px) {
  .backend-error-panel {
    height: min(820px, calc(100vh - 28px));
  }
}

@media (max-width: 560px) {
  .backend-error-page {
    padding: 12px;
  }

  .backend-error-panel {
    height: calc(100vh - 24px);
    padding: 24px 16px;
    border-radius: 22px;
  }

  .backend-error-message {
    padding: 16px;
    border-radius: 14px;
    font-size: 13px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .backend-error-page *,
  .backend-error-page *::before,
  .backend-error-page *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.001ms !important;
  }
}
</style>
