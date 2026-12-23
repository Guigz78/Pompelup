/* Pilote d'essai : joue tout seul dans le Simulateur et affiche un diagnostic. Branche d'essai seulement, jamais dans l'appli. */
(() => {
  const T0 = performance.now(), errs = [], steps = [], posts = [], sons = []; let ctx = null, tag = null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) window.AudioContext = window.webkitAudioContext = class extends AC { constructor(...a) { super(...a); ctx = this; } };
  addEventListener('error', e => errs.push(String(e.message || 'ressource ' + (e.target && (e.target.src || e.target.href) || '?')).slice(0, 170)), true);
  addEventListener('unhandledrejection', e => errs.push('promesse ' + String(e.reason && e.reason.message || e.reason).slice(0, 170)));
  if (window.PompeNative) { const p = window.PompeNative.post; window.PompeNative.post = (t, d) => { if (t !== 'haptic') posts.push(`${((performance.now() - T0) / 1000).toFixed(2)} ${t}${typeof d === 'string' ? ' ' + d.slice(0, 12) : ''}`); return p(t, d); }; }
  const wait = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s), vis = e => e && !e.disabled && e.getClientRects().length > 0;
  const now = () => ((performance.now() - T0) / 1000).toFixed(1);
  const note = t => { steps.push(`${now()} ${t}`); if (!tag) { tag = document.createElement('div'); tag.style.cssText = 'position:fixed;left:30px;bottom:1px;z-index:2147483646;font:700 9px/1.1 monospace;color:#f0f;background:rgba(255,255,255,.85);pointer-events:none'; document.documentElement.append(tag); } tag.textContent = `${now()} ${t}`; };
  const tap = async (s, after = 1200, max = 12000) => { const t = performance.now(); while (performance.now() - t < max) { const e = $(s); if (vis(e)) { e.click(); note('touche ' + s); await wait(after); return true; } await wait(120); } note('ABSENT ' + s); return false; };
  const fps = async ms => { let n = 0, on = true; const t = performance.now(); const f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await wait(ms); on = false; return Math.round(n * 1000 / (performance.now() - t)); };
  const mesure = {};
  function facts() {
    const cs = getComputedStyle(document.documentElement), d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;height:100dvh;width:1px'; document.body.append(d); const dvh = d.offsetHeight; d.remove();
    const g = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl'), x = g && g.getExtension('WEBGL_debug_renderer_info');
    return [
      `écran ${innerWidth}x${innerHeight} @${devicePixelRatio} · 100dvh ${dvh} · haut ${cs.getPropertyValue('--safe-t').trim()} · bas ${cs.getPropertyValue('--safe-b').trim()}`,
      `iOS ${(navigator.userAgent.match(/OS ([\d_]+)/) || [])[1]} · polices ${['900 20px "Sansita Swashed"', '800 20px "Baloo 2"', '800 20px Nunito'].map(f => document.fonts.check(f) ? 'oui' : 'NON').join(' ')}`,
      `webgl ${g ? (x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'oui') : 'NON'} · 3D ${window.Pompe3D && Pompe3D.ok() ? 'ok' : 'NON'} · mouvement réduit ${matchMedia('(prefers-reduced-motion: reduce)').matches}`,
      `audioSession ${navigator.audioSession ? navigator.audioSession.type : 'absente'} · contexte ${ctx ? ctx.state : 'aucun'} · partage ${!!navigator.share} · presse-papiers ${!!navigator.clipboard}`,
      ...Object.entries(mesure).map(([k, v]) => `${k} : ${v}`),
    ];
  }
  async function diag(ms) {
    const e = document.createElement('pre'); e.style.cssText = 'position:fixed;inset:0;z-index:2147483647;margin:0;padding:64px 12px 40px;overflow:hidden;font:600 9.5px/1.3 monospace;color:#111;background:#fff;white-space:pre-wrap;word-break:break-word';
    e.textContent = ['— MESURES —', ...facts(), '— MESSAGES —', posts.slice(0, 14).join(' | '), '— SONS —', ...sons, '— ERREURS ' + errs.length + ' —', ...errs.slice(0, 10), '— ÉTAPES —', steps.filter(s => /ABSENT|manche|fin/.test(s)).join(' | ')].join('\n');
    document.documentElement.append(e); await wait(ms); e.remove();
  }
  async function partie() {
    await tap('#btn-play', 1600);
    for (let r = 0; r < 14; r++) {
      let t = performance.now(), ok = false;
      while (performance.now() - t < 25000) {
        if ($('#screen-results').classList.contains('is-active')) return;
        const q = $('#qod'); if (q && !q.hidden) { note('question bonus'); await wait(1500); const c = [...q.querySelectorAll('button')].find(vis); if (c) c.click(); await wait(2200); }
        const c = $('.choice'); if (vis(c) && !$('#screen-game').classList.contains('is-reveal')) { ok = true; break; }
        await wait(120);
      }
      if (!ok) { note('manche introuvable'); return; }
      await wait(1900);
      const a = $('#player'), tw = $('#tw-tag'), th = tw && vis(tw) ? tw.textContent.trim() : 'normale';
      sons.push(`${r + 1} ${th} : lecteur ${a.paused ? 'arrêté' : 'joue'} ${a.currentTime.toFixed(1)} s${a.error ? ' ERREUR ' + a.error.code : ''} · contexte ${ctx ? ctx.state : '—'}`);
      note(`manche ${r + 1} ${th}`);
      const l = [...document.querySelectorAll('.choice')].filter(vis); if (l.length) l[r % l.length].click();
      await wait(1500);
      t = performance.now(); while (performance.now() - t < 9000 && !vis($('#btn-next'))) await wait(120);
      if (vis($('#btn-next'))) $('#btn-next').click();
      await wait(500);
    }
  }
  addEventListener('load', async () => {
    let vu = false; try { vu = localStorage.getItem('essai') === 'fini'; } catch (e) { errs.push('stockage ' + e.message); }
    if (vu) { await wait(6200); note(`rouverte : pseudo « ${$('#hh-name').textContent} »`); await diag(60000); return; }
    let t = performance.now(); while ($('#intro') && performance.now() - t < 9000) await wait(100);
    mesure['ouverture finie à'] = now() + ' s'; await wait(2600);
    for (let k = 0; k < 3; k++) await tap('#onb-next', 3600);
    await wait(900); note('connexion'); await tap('#auth-guest', 1600);
    if (vis($('#wl-name'))) { const i = $('#wl-name'); i.value = 'Mamie Jo'; i.dispatchEvent(new Event('input', { bubbles: true })); await wait(900); await tap('#wl-go', 1500); }
    try { localStorage.setItem('essai', 'fini'); } catch (e) { errs.push('stockage ' + e.message); }
    note('accueil'); await wait(2500); mesure['images par seconde, accueil'] = `${await fps(2500)} (3D vivante : ${$('#hm-char canvas') ? 'oui' : 'non'})`; await wait(800);
    for (const k of ['boosters', 'pass', 'collection', 'shop']) { await tap(`#tabbar .tab[data-tab="${k}"]`, 2600); }
    await tap('#tabbar .tab[data-tab="home"]', 500); await tap('#me-btn', 2600); await tap('#tabbar .tab[data-tab="home"]', 500);
    await tap('#mode-multi', 2600); await tap('#tabbar .tab[data-tab="home"]', 500); await tap('#hm-skins', 3800); await tap('#sv-close', 700, 3000);
    await tap('#tabbar .tab[data-tab="home"]', 900);
    await partie(); note('fin de partie'); await wait(2800); if (vis($('#streak-ok'))) { await wait(1200); $('#streak-ok').click(); await wait(900); }
    await wait(2500); scrollTo(0, 420); await wait(2200); scrollTo(0, 0); await wait(400);
    await tap('#btn-share', 4200); await tap('#sh-save', 3000); await diag(6500); await tap('#sh-go', 9000); note('fin');
  });
})();
