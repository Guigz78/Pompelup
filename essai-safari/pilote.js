// Posé dans la page d'essai. Première partie : avant tout le reste. Seconde partie : juste après three.js.
(() => {
  const Q = new URLSearchParams(location.search), OU = Q.get('ou') || 'inconnu', post = (r, b) => fetch(`/${r}${r.includes('?') ? '&' : '?'}ou=${OU}`, { method: 'POST', body: b }).catch(() => 0);
  window.__note = t => post('note', t); window.__image = (n, u) => post(`image?n=${n}`, u); window.__fin = () => post('fin', '');
  ['error', 'warn'].forEach(k => { const f = console[k]; console[k] = (...a) => { f.apply(console, a); __note(`${k.toUpperCase()} ${a.map(x => (x && x.stack) || String(x)).join(' ').slice(0, 2500)}`); }; });
  addEventListener('error', e => __note(`PLANTAGE ${e.message} ${e.filename}:${e.lineno}`)); addEventListener('unhandledrejection', e => __note(`PROMESSE ${e.reason && (e.reason.stack || e.reason)}`));
  localStorage.setItem('pompelup_quiz_v1', JSON.stringify({ guest: true, onboarded: true, tutoSeen: true, name: 'Mamie Jo', xp: 5200, games: 6, coins: 9000, streak: { count: 2, last: new Date().toISOString().slice(0, 10) }, prefs: { cat: 'all', mode: 'choice', rounds: 10 }, owned: { skin: ['rookie', 'croco'], acc: [], disc: ['classic'], theme: ['nuit'], fx: ['sparks'] }, equip: { skin: 'croco', acc: {}, disc: 'classic', theme: 'nuit', fx: 'sparks' } }));
})();
/* APRÈS THREE */
(() => {
  const W = THREE.WebGLRenderer, L = window.__R = []; THREE.WebGLRenderer = function (p) { const r = new W(Object.assign({}, p, { preserveDrawingBuffer: true })); L.push(r); return r; };
  const dodo = ms => new Promise(r => setTimeout(r, ms)), jusqua = async (f, ms) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return Math.round(performance.now() - t); await dodo(60); } return -1; };
  const rates = () => L.flatMap(r => r.info.programs || []).filter(p => p.diagnostics).map(p => `${p.name} ${p.diagnostics.runnable} ${(p.diagnostics.programLog || '').slice(0, 300)} | V ${(p.diagnostics.vertexShader.log || '').slice(0, 300)} | F ${(p.diagnostics.fragmentShader.log || '').slice(0, 300)}`);
  const cadence = async ms => { let n = 0, on = true; const f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await dodo(ms); on = false; return (n * 1000 / ms).toFixed(0); };
  const brut = async (n, r) => { const g = r.getContext(), w = r.domElement.width, h = r.domElement.height, px = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); let k = 0; for (let i = 3; i < px.length; i += 4) if (px[i]) k++; await fetch(`/brut?n=${n}&w=${w}&h=${h}&ou=${new URLSearchParams(location.search).get('ou')}`, { method: 'POST', body: px }); return `${w}x${h}, ${Math.round(k * 400 / px.length)} % peint`; };
  const essai = async (nom, f) => { const t = performance.now(); let r; try { r = await f(); } catch (e) { r = 'ERREUR ' + e.message; } await __note(`${nom} : ${r} (${Math.round(performance.now() - t)} ms)`); };
  addEventListener('load', async () => {
    const st = document.createElement('style'); st.textContent = '*, *::before, *::after { animation: none !important; } .cp-air { display: none !important; }'; document.head.append(st);
    const only = new URLSearchParams(location.search).get('ids'), S = PompeChar.SKINS.filter(s => !only || only.split(',').includes(s.id));
    try {
      const g = document.createElement('canvas').getContext('webgl2'), d = g && g.getExtension('WEBGL_debug_renderer_info'); await __note(`${navigator.userAgent} | écran ${innerWidth}x${innerHeight} ×${devicePixelRatio} | WebGL2 ${!!g} ${g ? g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER) : ''}`);
      const h = document.querySelector('#hm-char'), t = await jusqua(() => h.classList.contains('is-live'), 45000); await __note(`accueil : 3D en direct après ${t} ms`); await dodo(600);
      await __note(`accueil : ${await brut('direct-accueil', L[L.length - 1])}, ${await cadence(1500)} images/s`); const LR = L[L.length - 1]; Pompe3D.stopLive();
      // en direct : les personnages aux matières spéciales, l'un après l'autre
      for (const s of S.filter(s => s.kind !== 'human')) { h.innerHTML = PompeChar.html(s); PompeChar.live(h, s, { stage: '#FFC21A' }); const k = await jusqua(() => h.classList.contains('is-live'), 25000); await dodo(300); await __note(`${s.id} : en direct après ${k} ms, ${await brut('direct-' + s.id, LR)}, ${await cadence(700)} images/s, mémoire ${JSON.stringify(LR.info.memory)}`); Pompe3D.stopLive(); await dodo(60); }
      await __note(`matières refusées : ${rates().join(' ; ') || 'aucune'}`);
      // les images calculées par ce Safari (accessoires, pose assise) : la méthode du jeu
      const ph = PompeChar.accById('ph-gold'), un = async (n, s, o) => essai(n, async () => { const r = Pompe3D.render(s, Object.assign({ accs: s.acc || {}, mood: 'happy', q: .7, rays: 24 }, o)); await __image(n, r.url); return `${r.url.slice(5, 15)} ${Math.round(r.url.length / 1000)} ko`; });
      await un('assis-rookie', PompeChar.byId('rookie'), { sit: true }); await un('casque-elvis', PompeChar.byId('elvis'), { accs: { ears: ph } });
      for (const s of S) await un('skin-' + s.id, s, {});
      await __note(`matières refusées : ${rates().join(' ; ') || 'aucune'}`);
      await essai('partie et carte à partager', async () => {
        const q = s => document.querySelector(s); q('#btn-play').click(); if (await jusqua(() => __PQ.G.phase === 'playing', 25000) < 0) return `partie non lancée (${__PQ.G.phase})`;
        const G = __PQ.G, a = document.querySelector('audio'); await dodo(1200); await __note(`partie lancée : ${G.song.title}, son ${[...document.querySelectorAll('audio')].map(x => `${x.paused ? 'en pause' : 'en lecture'} ${x.currentTime.toFixed(1)} s`).join(' / ') || 'sans balise'}`);
        G.results = G.songs.slice(0, 9).map((s, k) => ({ song: s, ok: k < 7, pts: 1200, time: 2 })); G.i = 9; G.score = 17000; G.qodOk = false; [...document.querySelectorAll('.choice')].find(x => x.dataset.id === G.song.id).click();
        await dodo(600); q('#btn-next').click(); await dodo(3000); const o = q('#streak-overlay'); if (o && !o.hidden) q('#streak-ok').click(); await dodo(500);
        q('#btn-share').click(); if (await jusqua(() => q('#sh-img').naturalWidth > 0, 20000) < 0) return 'PAS DE CARTE';
        const b = await (await fetch(q('#sh-img').src)).blob(), u = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); await __image('carte', u); return `${b.type} ${Math.round(b.size / 1000)} ko, ${q('#sh-img').naturalWidth}x${q('#sh-img').naturalHeight}`;
      });
      // qu'est-ce qui coince dans ce Safari ? (chaque essai peut bloquer 15 s)
      await essai('toile 2D simple', () => { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 100, 100); return c.toDataURL().length; });
      await essai('toile 2D en mémoire', () => { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#f00'; x.fillRect(0, 0, 100, 100); return c.toDataURL().length; });
      await essai('toile 3D recopiée', () => { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); x.drawImage(LR.domElement, 0, 0, 200, 200); return c.toDataURL().length; });
    } catch (e) { await __note(`PILOTE ${e.stack || e}`); }
    __fin();
  });
})();
