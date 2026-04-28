import { composeCharacter } from '@gng/character';
import {
  DEFAULT_EMOJI_SET,
  NOTE_MAX,
  RESOURCE_EMOJI,
  RESOURCE_LABEL,
  type ResourceBalances,
} from '@gng/shared';
import { api, ApiError, WEB_BASE, type SiteContext } from './api.js';
import { WIDGET_CSS } from './styles.js';

interface WidgetConfig {
  position?: 'bottom-left' | 'bottom-right';
  accent?: string;
  parade?: 'auto' | 'manual';
}

declare global {
  interface Window {
    GlowingNeonGlitter?: WidgetConfig;
    gng?: {
      ready(): Promise<GlitterApi>;
    };
  }
}

interface GlitterApi {
  user: { current(): unknown };
  popby(input: { emoji: string; note?: string }): Promise<unknown>;
  parade: { show(): void; hide(): void };
}

const TAG = 'gng-widget';

class GlitterWidget extends HTMLElement {
  private root!: ShadowRoot;
  private siteKey = '';
  private siteCtx: SiteContext | null = null;
  private user: Awaited<ReturnType<typeof api.me>>['user'] = null;
  private expanded = false;
  private paradeEl: HTMLElement | null = null;
  private outsideClickHandler = this.onOutsideClick.bind(this);

  static get observedAttributes(): string[] {
    return ['data-site-key'];
  }

  connectedCallback(): void {
    this.root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = WIDGET_CSS;
    this.root.appendChild(style);

    const config = window.GlowingNeonGlitter ?? {};
    if (config.position) this.dataset['position'] = config.position;
    if (config.accent) this.style.setProperty('--gng-accent', config.accent);

    this.siteKey = this.getAttribute('data-site-key') ?? '';
    void this.bootstrap();
    document.addEventListener('click', this.outsideClickHandler);
  }

  disconnectedCallback(): void {
    document.removeEventListener('click', this.outsideClickHandler);
    this.hideParade();
  }

  private async bootstrap(): Promise<void> {
    try {
      const [siteRes, meRes] = await Promise.all([
        this.siteKey ? api.siteByKey(this.siteKey) : Promise.resolve(null),
        api.me().catch(() => ({ user: null })),
      ]);
      this.siteCtx = siteRes;
      this.user = meRes.user;
      this.render();
    } catch (err) {
      // Site key invalid or not verified — still render in degraded mode.
      console.warn('[gng] bootstrap failed', err);
      this.renderError(err instanceof ApiError ? err.message : 'glitter offline');
    }
  }

  private onOutsideClick(e: MouseEvent): void {
    if (!this.expanded) return;
    if (e.composedPath().includes(this)) return;
    this.expanded = false;
    this.render();
  }

  private toggle(): void {
    this.expanded = !this.expanded;
    this.render();
  }

  /* ----------------------------- rendering ----------------------------- */

  private render(): void {
    this.clearContent();
    const badge = this.renderBadge();
    this.root.appendChild(badge);
    if (this.expanded) {
      const panel = this.renderPanel();
      this.root.appendChild(panel);
    }
  }

  private clearContent(): void {
    // Keep the <style> but remove everything else.
    const children = Array.from(this.root.children);
    for (const c of children) {
      if (c.tagName.toLowerCase() !== 'style') c.remove();
    }
  }

  private renderError(message: string): void {
    this.clearContent();
    const div = document.createElement('div');
    div.className = 'badge';
    div.innerHTML = `<span class="warning" style="padding:4px 8px">⚠ ${escape(message)}</span>`;
    this.root.appendChild(div);
  }

  private renderBadge(): HTMLElement {
    const wrap = document.createElement('button');
    wrap.className = 'badge';
    wrap.setAttribute('aria-label', 'open Glowing Neon Glitter');
    wrap.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggle();
    });

    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.innerHTML = this.user?.character
      ? composeCharacter(this.user.character, { size: 36 })
      : '✨';
    wrap.appendChild(avatar);

    if (this.siteCtx) {
      const count = document.createElement('span');
      count.className = 'count';
      count.textContent = `(${this.siteCtx.visitorsToday})`;
      count.setAttribute('aria-label', `${this.siteCtx.visitorsToday} visitors today`);
      count.addEventListener('click', (e) => {
        e.stopPropagation();
        void this.toggleParade();
      });
      wrap.appendChild(count);
    }
    return wrap;
  }

  private renderPanel(): HTMLElement {
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Glowing Neon Glitter');

    const close = document.createElement('button');
    close.className = 'close';
    close.setAttribute('aria-label', 'close');
    close.textContent = '×';
    close.addEventListener('click', () => this.toggle());
    panel.appendChild(close);

    if (!this.siteCtx) {
      panel.appendChild(this.renderOfflineBody());
      return panel;
    }

    if (!this.user) {
      panel.appendChild(this.renderStateA()); // first-time visitor
    } else if (this.user.handle === this.siteCtx.site.ownerHandle) {
      panel.appendChild(this.renderStateC()); // signed-in owner viewing their own site
    } else {
      panel.appendChild(this.renderStateB()); // signed-in visitor on someone else's site
    }

    return panel;
  }

  /* ------------------------------ states ------------------------------ */

  private renderOfflineBody(): HTMLElement {
    const div = document.createElement('div');
    div.innerHTML = `
      <h3>✨ Glowing Neon Glitter</h3>
      <p>This site isn't fully connected to Glitter yet.</p>
      <a class="btn btn-ghost" href="${WEB_BASE}/" target="_blank" rel="noopener">Learn more</a>
    `;
    return div;
  }

  private renderStateA(): HTMLElement {
    const div = document.createElement('div');
    div.innerHTML = `
      <h3>✨ Glowing Neon Glitter ✨</h3>
      <p>This site is part of Glitter — a little social game on the open web.</p>
      <div class="row">
        <a class="btn" href="${WEB_BASE}/signup" target="_blank" rel="noopener">Make a character</a>
        <a class="btn btn-ghost" href="${WEB_BASE}/" target="_blank" rel="noopener">Learn more</a>
      </div>
    `;
    return div;
  }

  private renderStateB(): HTMLElement {
    const ctx = this.siteCtx!;
    const user = this.user!;
    const div = document.createElement('div');
    const balances = user.balances;
    div.innerHTML = `
      <h3>You're at ${escape(ctx.site.ownerHandle)}'s place 🌿</h3>
      <p class="muted">Reward here: ${RESOURCE_LABEL[ctx.site.resourceType]} ${RESOURCE_EMOJI[ctx.site.resourceType]}</p>
      <div class="row" data-popby></div>
      <hr class="divider" />
      <div class="muted">Your stash:</div>
      <div class="stash">${stashHtml(balances)}</div>
      <hr class="divider" />
      <div class="row">
        <button class="btn btn-ghost" data-wander>Wander → random site</button>
      </div>
    `;

    const popbyHost = div.querySelector<HTMLElement>('[data-popby]')!;
    popbyHost.appendChild(this.renderPopbyForm());

    const wanderBtn = div.querySelector<HTMLButtonElement>('[data-wander]')!;
    wanderBtn.addEventListener('click', async () => {
      try {
        const dest = await api.wander(this.siteKey);
        window.location.href = dest.url;
      } catch (err) {
        wanderBtn.textContent =
          err instanceof ApiError && err.code === 'empty_directory'
            ? 'No sites to wander to yet'
            : 'Wander failed';
      }
    });

    return div;
  }

  private renderStateC(): HTMLElement {
    const ctx = this.siteCtx!;
    const div = document.createElement('div');
    div.innerHTML = `
      <h3>🏠 Your place</h3>
      <p>${escape(ctx.site.domain)}<br />
        <span class="muted">Reward: ${RESOURCE_LABEL[ctx.site.resourceType]} ${RESOURCE_EMOJI[ctx.site.resourceType]}</span>
      </p>
      <p class="accent">Today: ${ctx.visitorsToday} visitors</p>
      <div class="row">
        <button class="btn btn-ghost" data-parade>See visitors</button>
        <a class="btn btn-ghost" href="${WEB_BASE}/sites" target="_blank" rel="noopener">⚙ Site settings</a>
      </div>
    `;
    div.querySelector('[data-parade]')!.addEventListener('click', () => void this.toggleParade());
    return div;
  }

  /* --------------------------- pop-by form --------------------------- */

  private renderPopbyForm(): HTMLElement {
    const wrap = document.createElement('div');
    wrap.style.flex = '1 1 100%';
    let selected: string = DEFAULT_EMOJI_SET[0];
    wrap.innerHTML = `
      <div class="emoji-row" role="radiogroup" aria-label="emoji"></div>
      <textarea class="note" maxlength="${NOTE_MAX}" placeholder="say hi (optional)"></textarea>
      <div class="row" style="margin-top:8px">
        <button class="btn" data-pop>👋 Pop by</button>
      </div>
    `;
    const emojiRow = wrap.querySelector<HTMLElement>('.emoji-row')!;
    for (const e of DEFAULT_EMOJI_SET) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = e;
      b.setAttribute('role', 'radio');
      if (e === selected) b.classList.add('selected');
      b.addEventListener('click', () => {
        selected = e;
        emojiRow.querySelectorAll('button').forEach((x) => x.classList.remove('selected'));
        b.classList.add('selected');
      });
      emojiRow.appendChild(b);
    }

    const popBtn = wrap.querySelector<HTMLButtonElement>('[data-pop]')!;
    const note = wrap.querySelector<HTMLTextAreaElement>('.note')!;
    popBtn.addEventListener('click', async () => {
      popBtn.disabled = true;
      try {
        const res = await api.popby({
          siteKey: this.siteKey,
          emoji: selected,
          note: note.value,
        });
        // Update local state and re-render.
        if (this.user) this.user.balances = res.balances;
        popBtn.textContent = '✓ Popped by today';
        this.showToast(`+${res.earned.amount} ${RESOURCE_EMOJI[res.earned.resource]}`);
        // Refresh visitor count.
        if (this.siteCtx) this.siteCtx.visitorsToday += 1;
      } catch (err) {
        if (err instanceof ApiError && err.code === 'daily_cap') {
          popBtn.textContent = '✓ Popped by today';
        } else if (err instanceof ApiError && err.code === 'self_popby') {
          popBtn.textContent = "Can't pop by yourself";
        } else {
          popBtn.textContent = 'Pop-by failed';
          popBtn.disabled = false;
        }
      }
    });
    return wrap;
  }

  private showToast(text: string): void {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    this.root.appendChild(t);
    setTimeout(() => t.remove(), 1900);
  }

  /* ----------------------------- parade ----------------------------- */

  private async toggleParade(): Promise<void> {
    if (this.paradeEl) {
      this.hideParade();
      return;
    }
    if (!this.siteKey) return;
    try {
      const data = await api.visitsByKey(this.siteKey);
      this.showParade(data.visits);
      setTimeout(() => this.hideParade(), 10_000);
    } catch (err) {
      console.warn('[gng] parade failed', err);
    }
  }

  private showParade(visits: import('@gng/shared').PublicVisit[]): void {
    if (this.paradeEl) this.paradeEl.remove();
    const el = document.createElement('div');
    el.className = 'parade';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'recent visitors');
    const max = 12;
    const slice = visits.slice(0, max);
    for (const v of slice) {
      const item = document.createElement('div');
      item.className = 'parade-item';
      item.tabIndex = 0;
      const portrait = v.visitor.character
        ? composeCharacter(v.visitor.character, { size: 60 })
        : '<span style="font-size:32px">✨</span>';
      const time = new Date(v.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const tipNote = v.note ? `<br /><span class="muted">"${escape(v.note)}"</span>` : '';
      item.innerHTML = `
        ${portrait}
        <span class="pip" aria-hidden="true">${escape(v.emoji)}</span>
        <span class="tip">@${escape(v.visitor.handle)} · ${time}${tipNote}</span>
      `;
      el.appendChild(item);
    }
    if (visits.length > max) {
      const more = document.createElement('div');
      more.className = 'parade-item';
      more.style.display = 'grid';
      more.style.placeItems = 'center';
      more.textContent = `+${visits.length - max}`;
      el.appendChild(more);
    }
    document.body.appendChild(el);
    this.paradeEl = el;
  }

  private hideParade(): void {
    this.paradeEl?.remove();
    this.paradeEl = null;
  }
}

function escape(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function stashHtml(b: ResourceBalances): string {
  return (['berries', 'gold', 'wood'] as const)
    .map((r) => `<span>${RESOURCE_EMOJI[r]} ${b[r] ?? 0}</span>`)
    .join('');
}

/* --------------------------- bootstrap --------------------------- */

function bootstrap(): void {
  if (!customElements.get(TAG)) {
    customElements.define(TAG, GlitterWidget);
  }

  // Find the script tag that loaded us, read data-site-key, then inject.
  // We match on `[data-site-key]` rather than `src*="widget.js"` so the
  // bundle works even when served from a custom path.
  const script =
    (document.currentScript as HTMLScriptElement | null) ??
    document.querySelector<HTMLScriptElement>('script[data-site-key]');
  if (!script) return;
  const key = script.dataset['siteKey'];
  if (!key) return;

  // Avoid double-mounting if the script is loaded twice.
  if (document.querySelector(TAG)) return;

  const el = document.createElement(TAG);
  el.setAttribute('data-site-key', key);
  document.body.appendChild(el);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}

// Tiny programmatic API.
window.gng = {
  ready: async () => {
    const el = document.querySelector<GlitterWidget>(TAG);
    if (!el) throw new Error('glitter widget not mounted');
    return {
      user: { current: () => null },
      popby: async () => {
        throw new Error('use the widget UI for v1');
      },
      parade: {
        show: () => {
          /* exposed in a future revision */
        },
        hide: () => {
          /* exposed in a future revision */
        },
      },
    };
  },
};
