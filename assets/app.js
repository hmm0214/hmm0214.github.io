{
  const root = document.documentElement, $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const morph = f => { if (!document.startViewTransition || calm) return f(); const v = document.startViewTransition(f); for (const p of [v.ready, v.finished]) p.catch(() => {}); };
  const two = (e, v) => `<span class="en">${e}</span><span class="vi">${v}</span>`;

  // language
  const setLang = l => {
    root.dataset.lang = root.lang = l; document.title = l === 'vi' ? 'Nguyễn Tuấn Kiệt, SOC analyst' : 'Kiet Nguyen, SOC analyst';
    for (const b of all('.lang button')) b.setAttribute('aria-pressed', b.id === 'lang-' + l);
  };
  setLang(root.dataset.lang);
  for (const l of ['en', 'vi']) $('lang-' + l).onclick = () => { try { localStorage.setItem('lang', l); } catch (e) {} morph(() => { setLang(l); measure(); frame(); }); };

  // scroll drives the bay: each story step is one camera stop
  let bay = null, stops = [], end = 0, workTop = 0, hidden = false, busy = false, parts = [];
  const links = all('.links a'), steps = all('.step');
  const measure = () => {
    const y = e => e.getBoundingClientRect().top + scrollY;
    stops = [0, ...steps.map(s => y(s) + s.offsetHeight / 2 - innerHeight / 2)]; workTop = y($('work')); end = y($('contact')); parts = links.map(a => y(document.querySelector(a.hash)));
  };
  const frame = () => {
    busy = false; const y = scrollY, h = innerHeight; let i = 0; while (i < stops.length - 2 && y > stops[i + 1]) i++;
    const v = i + clamp((y - stops[i]) / (stops[i + 1] - stops[i] || 1)), atEnd = y + h > end, covered = y > workTop && !atEnd;
    if (bay) {
      if (covered) hidden = true;
      if (atEnd) { const k = 5.5 + .5 * clamp((y + h - end) / (h * .8)); hidden ? bay.jump(k) : bay.go(k); hidden = false; } else if (!covered) { hidden ? bay.jump(v) : bay.go(v); hidden = false; }
      bay.run(!covered);
    }
    root.classList.toggle('at-top', y < h * .4); root.classList.toggle('at-end', atEnd); $('nav').classList.toggle('solid', y > workTop - 60);
    $('tags')?.classList.toggle('on', v > .72 && v < 1.45 && !atEnd);
    steps.forEach((s, k) => { const d = (y - stops[k + 1]) / h, t = s.firstElementChild, o = calm ? 1 : clamp(1.55 - Math.abs(d) * 2.6); t.style.setProperty('--o', o.toFixed(3)); t.style.setProperty('--s', calm ? 0 : (-d * 60).toFixed(1) + 'px'); });
    const n = parts.findLastIndex(p => y + h * .4 >= p); links.forEach((a, k) => k === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  const ask = () => { if (!busy) { busy = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, {passive: true}); addEventListener('resize', () => { measure(); ask(); }); addEventListener('load', () => { measure(); ask(); }); new ResizeObserver(() => { measure(); ask(); }).observe(document.body); measure(); frame();
  for (const a of all('a[href="#s1"]')) a.onclick = e => { e.preventDefault(); scrollTo({top: stops[1], behavior: calm ? 'auto' : 'smooth'}); }; // land where the camera rests

  // the 3D scene is an extra: without WebGL the still picture stays
  import('./scene.js').then(m => {
    const c = $('bay'); c.addEventListener('ready', () => root.classList.add('live'), {once: true});
    c.addEventListener('tooslow', () => { root.classList.remove('live'); $('tags').remove(); }, {once: true}); // keep the still picture on weak machines
    bay = m.start(c, {calm, labels: Object.fromEntries(all('#tags>div').map(d => [d.dataset.k, d]))}); window.bay = bay; hidden = true; frame();
  }).catch(e => console.warn('3D scene unavailable:', e.message));

  // screenshots
  const tabs = all('.tabs button'); let pick;
  tabs.forEach((b, i) => {
    b.onclick = async () => { // load first, then swap
      const src = `assets/img/${b.dataset.i}.png`, pre = new Image(); pick = b; pre.src = src; try { await pre.decode(); } catch (e) {} if (pick !== b) return;
      morph(() => { tabs.forEach(t => t.setAttribute('aria-selected', t === b)); const im = $('shot'); im.src = src; im.alt = b.dataset.en; $('cap').innerHTML = two(b.dataset.en.replace('&', '&amp;'), b.dataset.vi.replace('&', '&amp;')); });
    };
    b.onkeydown = e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (d) { const t = tabs[(i + d + tabs.length) % tabs.length]; t.focus(); t.click(); } };
  });

  // the Sigma rule: detections/sigma/windows/proc_creation_win_powershell_encoded_command.yml
  const flag = /[ ][-/–—―]e(c|n|nc|nco[a-z]*)?[ ]+[a-z0-9+/]{12,}/i, cmd = $('cmd');
  const test = () => {
    const s = cmd.value.replace(/\n/g, ' '), exe = (s.trim().match(/^"([^"]+)"|^\S+/) || [''])[0].replace(/"/g, ''), ps = /(^|\\)(powershell|pwsh)(\.exe)?$/i.test(exe), m = s.match(flag), hit = ps && m, v = $('verdict');
    v.dataset.hit = hit ? 1 : 0; v.firstElementChild.innerHTML = hit ? two('Alert, high', 'Cảnh báo, mức cao') : two('No alert', 'Không cảnh báo');
    v.lastElementChild.innerHTML = hit ? two('ATT&amp;CK T1059.001 and T1027.010. The marked part gave it away.', 'ATT&amp;CK T1059.001 và T1027.010. Phần được tô là thứ tố cáo nó.') : !ps ? two('The program is not PowerShell, so this rule stays quiet.', 'Chương trình không phải PowerShell nên luật này im lặng.') : two('PowerShell, but no flag followed by an encoded payload.', 'Có PowerShell nhưng không có cờ kèm nội dung mã hóa.');
    const pre = $('mark'); pre.textContent = ''; if (m) { const k = document.createElement('mark'); k.textContent = m[0].trim(); pre.append(s.slice(0, m.index + 1), k, s.slice(m.index + m[0].length)); } else pre.textContent = s;
  };
  const picks = [['Different case', 'Đổi hoa thường', 'PowerShell.exe -eNcOdEdCoMmAnD dwBoAG8AYQBtAGkA'], ['Shortest flag', 'Cờ ngắn nhất', 'pwsh.exe /ec dwBoAG8AYQBtAGkA'], ['Normal script', 'Script bình thường', 'powershell.exe -ExecutionPolicy Bypass -File C:\\Scripts\\backup.ps1'], ['Only the word', 'Chỉ nhắc tới cờ', 'powershell.exe -Command "Write-Host -enc test"']];
  $('picks').innerHTML = picks.map(p => `<button type="button">${two(p[0], p[1])}</button>`).join(''); [...$('picks').children].forEach((b, i) => b.onclick = () => { cmd.value = picks[i][2]; test(); }); cmd.oninput = test; test();

  // TrustWatch replay: scenario A3, times and scores from the recorded run
  const run = [[42, 22, 'ALLOW', 'The owner works as usual from a verified laptop.', 'Chủ phiên làm việc bình thường từ laptop đã xác minh.'], [52, 58, 'STEP-UP', 'The stolen token appears on another network without the device proof. MFA is demanded.', 'Token bị đánh cắp xuất hiện ở mạng khác, không có bằng chứng thiết bị. Hệ thống đòi MFA.'], [54, 100, 'REVOKE', 'One token in two places: replay confirmed. The session is closed for everyone.', 'Một token ở hai nơi cùng lúc: xác nhận bị dùng lại. Phiên bị đóng với tất cả.']];
  const plot = $('plot'), NS = {fill: 'none', stroke: 'currentColor'}; let T = 56, raf = 0;
  const draw = () => {
    const W = plot.clientWidth, H = plot.clientHeight; if (!W) return; const L = 0, R = W - 12, B = H - 34, X = t => L + (t - 41) / 15 * (R - L), Y = v => B - v / 100 * (B - 34), lim = [[30, 'MONITOR'], [50, 'STEP-UP'], [70, 'RESTRICT'], [85, 'REVOKE']];
    let d = '', v = 0, k = -1; run.forEach((r, i) => { if (T >= r[0]) { k = i; } });
    for (let t = 42; t <= Math.min(T, 56); t += .1) { const i = t < 52 ? 0 : t < 54 ? 1 : 2, a = run[i], b = run[i + 1]; v = b ? a[1] + (b[1] - a[1]) * clamp((t - a[0]) / (b[0] - a[0])) : 100; d += (d ? 'L' : 'M') + X(t).toFixed(1) + ',' + Y(v).toFixed(1); }
    const x = X(clamp(T, 42, 56));
    plot.innerHTML = `<rect x="0" y="${Y(100)}" width="${W}" height="${Y(85) - Y(100)}" fill="#6d1c0e"/>` + lim.map(([n, s]) => `<path d="M0,${Y(n)}H${W}" stroke="currentColor" stroke-opacity=".38"/><text x="8" y="${Y(n) - 7}">${s}</text>`).join('') + (W < 500 ? [42, 48, 54] : [42, 46, 50, 54]).map(t => `<text x="${X(t)}" y="${H - 8}" text-anchor="${t === 42 ? 'start' : 'middle'}">19:18:${t}</text>`).join('') +
      (d ? `<path d="${d}L${x},${B}L${X(42)},${B}Z" fill="#ffcf73" fill-opacity=".2"/><path d="${d}" fill="none" stroke="#ffcf73" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>` : '') + run.map(r => T >= r[0] ? `<circle cx="${X(r[0])}" cy="${Y(r[1])}" r="10" fill="#a5341f" stroke="#ffcf73" stroke-width="5"/><text x="${X(r[0]) + (r[0] === 54 ? 0 : 14)}" y="${Y(r[1]) + (r[0] === 54 ? -20 : 32)}" text-anchor="${r[0] === 54 ? 'middle' : 'start'}" style="font-size:20px;font-weight:600">${r[1]}</text>` : '').join('');
    const s = run[Math.max(0, k)]; $('risk').textContent = s[1]; if ($('dec').textContent !== s[2] || !$('why').innerHTML) { $('dec').textContent = s[2]; $('why').innerHTML = two(s[3], s[4]); }
  };
  const replay = () => { cancelAnimationFrame(raf); if (calm) { T = 56; return draw(); } const t0 = performance.now(), go = t => { T = 42 + Math.max(0, t - t0) / 1000 * 1.9; if (T > 56) T = 56; draw(); if (T < 56) raf = requestAnimationFrame(go); }; T = 42; raf = requestAnimationFrame(go); };
  new ResizeObserver(draw).observe(plot); $('again').onclick = replay;

  // reveals
  const once = (els, f, o) => { const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); f(e.target); } }, o); els.forEach(e => io.observe(e)); };
  const rv = all('.head,.screen,.three>div,.two>div,.score>div,.skills>div,.edu,.dawn h2'); rv.forEach(e => e.classList.add('rv')); once(rv, e => e.classList.add('in'), {rootMargin: '0px 0px -7% 0px'}); if (!calm) once([plot], replay, {threshold: .4});

  // copy address
  $('copy').onclick = async e => {
    const b = e.currentTarget, old = b.dataset.h || (b.dataset.h = b.innerHTML);
    try { await navigator.clipboard.writeText('nguyentuankietk43@gmail.com'); b.innerHTML = two('Copied', 'Đã sao chép'); } catch (x) { b.textContent = 'nguyentuankietk43@gmail.com'; }
    setTimeout(() => { b.innerHTML = old; }, 2000);
  };
}
