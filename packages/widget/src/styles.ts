import { BRAND } from '@gng/shared';

/**
 * Stylesheet for the widget shadow root. Kept as a plain string so we can
 * inject it via `adoptedStyleSheets` (or a `<style>` element fallback).
 */
export const WIDGET_CSS = `
:host {
  --gng-pink: ${BRAND.pink};
  --gng-cyan: ${BRAND.cyan};
  --gng-purple: ${BRAND.purple};
  --gng-lime: ${BRAND.lime};
  --gng-yellow: ${BRAND.yellow};
  --gng-bg: ${BRAND.bg};
  --gng-bg-elev: ${BRAND.bgElev};
  --gng-accent: var(--gng-pink);
  --gng-z: 2147483600;
  --gng-position: bottom-left;

  position: fixed;
  bottom: 16px;
  left: 16px;
  z-index: var(--gng-z);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  color: #F5EAFF;
  line-height: 1.4;
  --halo: 0 0 20px var(--gng-accent);
}

:host([data-position='bottom-right']) {
  left: auto;
  right: 16px;
}

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}

button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: transparent;
  border: none;
  padding: 0;
}

button:focus-visible {
  outline: 2px solid var(--gng-cyan);
  outline-offset: 2px;
  border-radius: 8px;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px 6px 6px;
  background: var(--gng-bg);
  border: 2px solid var(--gng-accent);
  border-radius: 999px;
  box-shadow: var(--halo);
  cursor: pointer;
  transition: transform 120ms ease;
}

.badge:hover { transform: translateY(-2px); }

.badge .avatar {
  width: 36px; height: 36px;
  border-radius: 50%;
  background: var(--gng-bg-elev);
  display: grid;
  place-items: center;
  overflow: hidden;
}

.badge .count {
  font-weight: 700;
  font-size: 13px;
  color: var(--gng-cyan);
  padding: 0 4px;
}

.panel {
  width: 320px;
  max-width: calc(100vw - 32px);
  margin-top: 8px;
  padding: 16px;
  background: var(--gng-bg);
  border: 2px solid var(--gng-accent);
  border-radius: 16px;
  box-shadow: var(--halo);
  position: relative;
}

.panel h3 {
  margin: 0 0 8px;
  font-size: 16px;
  letter-spacing: 0.02em;
}

.panel p { margin: 0 0 12px; }

.row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 14px;
  background: var(--gng-accent);
  color: #1A0A2A;
  font-weight: 700;
  border-radius: 999px;
  box-shadow: var(--halo);
  transition: transform 120ms ease, box-shadow 120ms ease;
}

.btn:hover { transform: translateY(-1px); }
.btn[disabled] { opacity: 0.5; cursor: default; transform: none; }

.btn-ghost {
  background: transparent;
  color: #F5EAFF;
  border: 1.5px solid rgba(245,234,255,0.3);
  box-shadow: none;
}

.btn-ghost:hover { border-color: var(--gng-cyan); color: var(--gng-cyan); }

.close {
  position: absolute;
  top: 8px; right: 10px;
  font-size: 18px;
  color: #F5EAFF80;
}

.close:hover { color: #F5EAFF; }

.stash {
  display: flex;
  gap: 12px;
  font-size: 13px;
  margin: 12px 0;
  padding: 8px 12px;
  background: var(--gng-bg-elev);
  border-radius: 12px;
}

.stash span { display: inline-flex; align-items: center; gap: 4px; }

.divider {
  border: none;
  border-top: 1px dashed rgba(245,234,255,0.2);
  margin: 12px 0;
}

.note {
  width: 100%;
  background: var(--gng-bg-elev);
  border: 1.5px solid rgba(245,234,255,0.2);
  border-radius: 10px;
  color: inherit;
  padding: 8px 10px;
  margin-top: 8px;
  resize: vertical;
  min-height: 56px;
  font: inherit;
}

.emoji-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 8px 0;
}

.emoji-row button {
  padding: 6px 8px;
  font-size: 18px;
  border-radius: 10px;
  background: var(--gng-bg-elev);
  border: 1.5px solid transparent;
}

.emoji-row button.selected {
  border-color: var(--gng-cyan);
  background: rgba(61,240,255,0.15);
}

.toast {
  position: absolute;
  left: 50%;
  bottom: -8px;
  transform: translate(-50%, 100%);
  background: var(--gng-bg);
  border: 1.5px solid var(--gng-accent);
  border-radius: 999px;
  padding: 4px 12px;
  white-space: nowrap;
  box-shadow: var(--halo);
  animation: toast-rise 1800ms ease forwards;
}

@keyframes toast-rise {
  0%   { transform: translate(-50%, 30%); opacity: 0; }
  20%  { transform: translate(-50%, -10%); opacity: 1; }
  80%  { transform: translate(-50%, -10%); opacity: 1; }
  100% { transform: translate(-50%, -40%); opacity: 0; }
}

.parade {
  position: fixed;
  left: 0; right: 0; bottom: 0;
  padding: 12px 16px;
  background: linear-gradient(0deg, rgba(20,9,31,0.95), rgba(20,9,31,0.6) 80%, transparent);
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
  pointer-events: none;
  animation: parade-rise 320ms cubic-bezier(0.2, 0.7, 0.3, 1.4);
}

@keyframes parade-rise {
  from { transform: translateY(100%); opacity: 0; }
  to   { transform: translateY(0); opacity: 1; }
}

.parade-item {
  pointer-events: auto;
  position: relative;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--gng-bg);
  border: 2px solid var(--gng-accent);
  box-shadow: 0 0 12px var(--gng-accent);
  overflow: visible;
}

.parade-item .pip {
  position: absolute;
  bottom: -4px; right: -4px;
  width: 24px; height: 24px;
  border-radius: 50%;
  background: var(--gng-bg-elev);
  display: grid;
  place-items: center;
  font-size: 14px;
  border: 1.5px solid var(--gng-accent);
}

.parade-item .tip {
  position: absolute;
  bottom: 70px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--gng-bg);
  border: 1.5px solid var(--gng-accent);
  border-radius: 10px;
  padding: 6px 10px;
  white-space: nowrap;
  font-size: 12px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 120ms ease;
  box-shadow: var(--halo);
  max-width: 240px;
  white-space: normal;
}

.parade-item:hover .tip,
.parade-item:focus-within .tip { opacity: 1; }

.muted { color: rgba(245,234,255,0.6); }
.accent { color: var(--gng-cyan); }
.warning { color: var(--gng-yellow); }
`;
