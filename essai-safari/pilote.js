// Posé dans la page d'essai. Première partie : avant tout le reste. Seconde partie : juste après three.js.
(() => {
  const Q = new URLSearchParams(location.search), OU = Q.get('ou') || 'inconnu', post = (r, b) => fetch(`/${r}${r.includes('?') ? '&' : '?'}ou=${OU}`, { method: 'POST', body: b }).catch(() => 0);
  window.__note = t => post('note', t); window.__image = (n, u) => post(`image?n=${n}`, u); window.__fin = () => post('fin', '');
  ['error', 'warn'].forEach(k => { const f = console[k]; console[k] = (...a) => { f.apply(console, a); __note(`${k.toUpperCase()} ${a.map(x => (x && x.stack) || String(x)).join(' ').slice(0, 2500)}`); }; });
  addEventListener('error', e => __note(`PLANTAGE ${e.message} ${e.filename}:${e.lineno}`)); addEventListener('unhandledrejection', e => __note(`PROMESSE ${e.reason && (e.reason.stack || e.reason)}`));
  localStorage.setItem('pompelup_quiz_v1', JSON.stringify({ guest: true, onboarded: true, tutoSeen: true, name: 'Mamie Jo', xp: 5200, games: 6, coins: 9000, owned: { skin: ['rookie', 'croco'], acc: [], disc: ['classic'], theme: ['nuit'], fx: ['sparks'] }, equip: { skin: 'croco', acc: {}, disc: 'classic', theme: 'nuit', fx: 'sparks' } }));
})();
/* APRÈS THREE */
(() => {
  const W = THREE.WebGLRenderer, L = window.__R = []; THREE.WebGLRenderer = function (p) { const r = new W(Object.assign({}, p, { preserveDrawingBuffer: true })); L.push(r); return r; };
  const dodo = ms => new Promise(r => setTimeout(r, ms)), jusqua = async (f, ms) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return Math.round(performance.now() - t); await dodo(60); } return -1; };
  const rates = () => L.flatMap(r => r.info.programs || []).filter(p => p.diagnostics).map(p => `${p.name} ${p.diagnostics.runnable} ${(p.diagnostics.programLog || '').slice(0, 300)} | V ${(p.diagnostics.vertexShader.log || '').slice(0, 300)} | F ${(p.diagnostics.fragmentShader.log || '').slice(0, 300)}`);
  const cadence = async ms => { let n = 0, on = true; const f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await dodo(ms); on = false; return (n * 1000 / ms).toFixed(0); };
  addEventListener('load', async () => {
    const st = document.createElement('style'); st.textContent = '*, *::before, *::after { animation: none !important; } .cp-air { display: none !important; }'; document.head.append(st);
    try {
      const g = document.createElement('canvas').getContext('webgl2'), d = g && g.getExtension('WEBGL_debug_renderer_info'); await __note(`${navigator.userAgent} | écran ${innerWidth}x${innerHeight} ×${devicePixelRatio} | WebGL2 ${!!g} ${g ? g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER) : ''} | webp ${document.createElement('canvas').toDataURL('image/webp').slice(5, 15)}`);
      const h = document.querySelector('#hm-char'), t = await jusqua(() => h.classList.contains('is-live'), 45000); await __note(`accueil : 3D en direct après ${t} ms`); await dodo(900);
      const c = h.querySelector('canvas'); if (c) await __image('direct-accueil', c.toDataURL('image/png')); await __note(`fluidité accueil : ${await cadence(2500)} images/s, danse ${Pompe3D.liveNow && Pompe3D.liveNow.dance}`); Pompe3D.stopLive();
      const only = new URLSearchParams(location.search).get('ids'), S = PompeChar.SKINS.filter(s => !only || only.split(',').includes(s.id));
      // en direct : les personnages aux matières spéciales, l'un après l'autre
      const M = S.filter(s => s.kind !== 'human'); for (const s of M) { h.innerHTML = PompeChar.html(s); PompeChar.live(h, s, { stage: '#FFC21A' }); const k = await jusqua(() => h.classList.contains('is-live'), 25000); await dodo(500); const v = h.querySelector('canvas'); if (v) await __image(`direct-${s.id}`, v.toDataURL('image/png')); await __note(`${s.id} : en direct après ${k} ms, ${await cadence(1000)} images/s`); Pompe3D.stopLive(); await dodo(150); }
      Pompe3D.stopLive(); await __note(`matières refusées : ${rates().join(' ; ') || 'aucune'}`);
      // toutes les images fixes, calculées par ce Safari
      for (const s of S) { const k = performance.now(); try { const r = Pompe3D.render(s, { accs: s.acc || {}, mood: 'happy', q: .7, ss: 1, rays: 24 }); await __image(`skin-${s.id}`, r.url); await __note(`${s.id} : image en ${Math.round(performance.now() - k)} ms`); } catch (e) { await __note(`ÉCHEC ${s.id} ${e.message} ${rates().join(' ; ')}`); } await dodo(20); }
    } catch (e) { await __note(`PILOTE ${e.stack || e}`); }
    __fin();
  });
})();
