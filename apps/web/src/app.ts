import { composeCharacter, randomCharacter } from '@gng/character';
import { NEON_PALETTE, RESOURCE_EMOJI, RESOURCE_LABEL, type CharacterInput } from '@gng/shared';
import { api, ApiError } from './api.js';

void main();

async function main(): Promise<void> {
  await renderNav();
  const route = document.querySelector<HTMLElement>('[data-route]')?.dataset['route'];
  switch (route) {
    case 'signup':
      mountSignup();
      break;
    case 'login':
      mountLogin();
      break;
    case 'character':
      await mountCharacter();
      break;
    case 'sites':
      await mountSites();
      break;
    default:
      await mountHome();
  }
}

/* ------------------------------ shared ------------------------------ */

async function renderNav(): Promise<void> {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!nav) return;
  try {
    const { user } = await api.me();
    if (user) {
      nav.innerHTML = `
        <a href="/web/character.html">@${escape(user.handle)}</a>
        <a href="/web/sites.html">my sites</a>
        <a href="#" data-logout>sign out</a>
      `;
      nav.querySelector<HTMLElement>('[data-logout]')!.addEventListener('click', async (e) => {
        e.preventDefault();
        await api.logout();
        location.href = '/';
      });
    } else {
      nav.innerHTML = `<a href="/web/login.html">sign in</a><a href="/web/signup.html">sign up</a>`;
    }
  } catch {
    /* fall through — degraded nav */
  }
}

function showMessage(host: HTMLElement | null, kind: 'error' | 'success', text: string): void {
  if (!host) return;
  host.innerHTML = `<div class="${kind}">${escape(text)}</div>`;
}

function escape(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/* ------------------------------ home ------------------------------ */

async function mountHome(): Promise<void> {
  const portrait = document.querySelector<HTMLElement>('[data-portrait]');
  if (portrait) {
    portrait.innerHTML = composeCharacter(randomCharacter('Sparkle', NEON_PALETTE), { size: 240 });
  }
}

/* ------------------------------ auth ------------------------------ */

function mountSignup(): void {
  const form = document.querySelector<HTMLFormElement>('[data-form]');
  if (!form) return;
  const msg = form.querySelector<HTMLElement>('[data-message]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    try {
      await api.signup({
        email: String(data.get('email') ?? ''),
        password: String(data.get('password') ?? ''),
        handle: String(data.get('handle') ?? '').toLowerCase(),
        displayName: String(data.get('displayName') ?? '').trim() || undefined,
      });
      location.href = '/web/character.html';
    } catch (err) {
      showMessage(msg, 'error', err instanceof ApiError ? err.message : 'signup failed');
    }
  });
}

function mountLogin(): void {
  const form = document.querySelector<HTMLFormElement>('[data-form]');
  if (!form) return;
  const msg = form.querySelector<HTMLElement>('[data-message]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    try {
      await api.login({
        email: String(data.get('email') ?? ''),
        password: String(data.get('password') ?? ''),
      });
      location.href = '/web/sites.html';
    } catch (err) {
      showMessage(msg, 'error', err instanceof ApiError ? err.message : 'login failed');
    }
  });
}

/* --------------------------- character creator --------------------------- */

const CATEGORIES = [
  { key: 'bodies', label: 'Body', target: 'bodyId' },
  { key: 'heads', label: 'Head', target: 'headId' },
  { key: 'eyes', label: 'Eyes', target: 'eyesId' },
  { key: 'noses', label: 'Nose', target: 'noseId' },
  { key: 'mouths', label: 'Mouth', target: 'mouthId' },
] as const;

async function mountCharacter(): Promise<void> {
  const me = await api.me().catch(() => null);
  if (!me?.user) {
    location.href = '/web/login.html';
    return;
  }

  const parts = await api.getParts();
  let current: CharacterInput =
    (await api.getCharacter()).character ?? randomCharacter('Sparkle', NEON_PALETTE);

  const preview = document.querySelector<HTMLElement>('[data-preview]')!;
  const tabsHost = document.querySelector<HTMLElement>('[data-tabs]')!;
  const grid = document.querySelector<HTMLElement>('[data-grid]')!;
  const nameInput = document.querySelector<HTMLInputElement>('[data-name]')!;
  const msg = document.querySelector<HTMLElement>('[data-message]');

  let activeTab: (typeof CATEGORIES)[number]['key'] | 'color' = 'bodies';

  function rerender(): void {
    preview.innerHTML = composeCharacter(current, { size: 220 });
    nameInput.value = current.name;
    tabsHost.innerHTML = '';
    for (const cat of CATEGORIES) {
      const b = document.createElement('button');
      b.textContent = cat.label;
      b.type = 'button';
      if (activeTab === cat.key) b.classList.add('active');
      b.addEventListener('click', () => {
        activeTab = cat.key;
        rerender();
      });
      tabsHost.appendChild(b);
    }
    const colorTab = document.createElement('button');
    colorTab.textContent = 'Color';
    colorTab.type = 'button';
    if (activeTab === 'color') colorTab.classList.add('active');
    colorTab.addEventListener('click', () => {
      activeTab = 'color';
      rerender();
    });
    tabsHost.appendChild(colorTab);

    grid.innerHTML = '';
    if (activeTab === 'color') {
      for (const c of NEON_PALETTE) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'swatch-tile';
        tile.style.background = c;
        if (current.bodyColor.toLowerCase() === c.toLowerCase()) tile.classList.add('active');
        tile.addEventListener('click', () => {
          current.bodyColor = c;
          rerender();
        });
        grid.appendChild(tile);
      }
    } else {
      const list = parts[activeTab];
      const targetKey = CATEGORIES.find((c) => c.key === activeTab)!.target;
      for (const p of list) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'part-tile';
        tile.textContent = p.label;
        if ((current as Record<string, unknown>)[targetKey] === p.id) tile.classList.add('active');
        tile.addEventListener('click', () => {
          (current as unknown as Record<string, string>)[targetKey] = p.id;
          rerender();
        });
        grid.appendChild(tile);
      }
    }
  }

  rerender();

  nameInput.addEventListener('input', () => {
    current.name = nameInput.value.slice(0, 24) || 'Sparkle';
    preview.innerHTML = composeCharacter(current, { size: 220 });
  });

  document.querySelector<HTMLButtonElement>('[data-shuffle]')!.addEventListener('click', () => {
    current = { ...randomCharacter(current.name || 'Sparkle', NEON_PALETTE) };
    rerender();
  });

  document.querySelector<HTMLButtonElement>('[data-save]')!.addEventListener('click', async () => {
    try {
      await api.putCharacter(current);
      showMessage(msg, 'success', 'saved!');
    } catch (err) {
      showMessage(msg, 'error', err instanceof ApiError ? err.message : 'save failed');
    }
  });
}

/* ------------------------------- sites ------------------------------- */

async function mountSites(): Promise<void> {
  const me = await api.me().catch(() => null);
  if (!me?.user) {
    location.href = '/web/login.html';
    return;
  }

  const claim = document.querySelector<HTMLFormElement>('[data-form-claim]')!;
  const claimMsg = document.querySelector<HTMLElement>('[data-message-claim]');
  const list = document.querySelector<HTMLElement>('[data-sites-list]')!;

  async function refresh(): Promise<void> {
    const { sites } = await api.mySites();
    if (!sites.length) {
      list.textContent = 'no sites yet';
      return;
    }
    list.innerHTML = '';
    for (const s of sites) {
      const card = document.createElement('div');
      card.className = 'card';
      card.style.maxWidth = 'none';
      card.style.margin = '12px 0';
      const installer = `<script src="${location.origin}/widget.js"\n  data-site-key="${escape(
        s.siteKey,
      )}"\n  defer></script>`;
      const meta = `<meta name="gng-site-key" content="${escape(s.siteKey)}" />`;
      card.innerHTML = `
        <strong>${escape(s.siteName)}</strong> · <span class="muted">${escape(s.domain)}</span>
        <div class="muted">Reward: ${RESOURCE_LABEL[s.resourceType]} ${RESOURCE_EMOJI[s.resourceType]} · Today: ${s.visitorsToday} · This week: ${s.visitorsThisWeek}</div>
        <div class="muted" style="margin-top:8px">${
          s.verified ? '<span class="success">✓ verified</span>' : '<span class="error">awaiting verification</span>'
        }</div>
        <h4>1. Drop the script tag</h4>
        <div class="installer">${escape(installer)}</div>
        <h4 style="margin-top:12px">2. Or verify with a meta tag</h4>
        <div class="installer">${escape(meta)}</div>
        <h4 style="margin-top:12px">DNS TXT alternative</h4>
        <div class="installer">_gng-verify.${escape(s.domain)} TXT "${escape(s.siteKey)}"</div>
        <div class="row" style="margin-top:12px">
          ${s.verified ? '' : '<button class="btn btn-ghost" data-verify>Re-check verification</button>'}
        </div>
      `;
      const verifyBtn = card.querySelector<HTMLButtonElement>('[data-verify]');
      verifyBtn?.addEventListener('click', async () => {
        verifyBtn.disabled = true;
        try {
          await api.verifySite(s.id);
          await refresh();
        } catch (err) {
          verifyBtn.textContent = err instanceof ApiError ? err.message : 'failed';
          verifyBtn.disabled = false;
        }
      });
      list.appendChild(card);
    }
  }

  claim.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(claim);
    try {
      await api.claimSite({
        domain: String(data.get('domain') ?? '').toLowerCase(),
        siteName: String(data.get('siteName') ?? ''),
        resourceType: String(data.get('resourceType') ?? 'berries') as never,
      });
      showMessage(claimMsg, 'success', 'claimed!');
      claim.reset();
      await refresh();
    } catch (err) {
      showMessage(claimMsg, 'error', err instanceof ApiError ? err.message : 'claim failed');
    }
  });

  await refresh();
}
