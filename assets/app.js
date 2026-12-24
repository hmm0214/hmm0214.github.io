{
  const root = document.documentElement, $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const morph = f => document.startViewTransition && !calm ? document.startViewTransition(f) : (f(), null);

  // language
  const lang = l => {
    root.dataset.lang = root.lang = l;
    document.title = l === 'vi' ? 'Nguyễn Tuấn Kiệt, SOC analyst' : 'Kiet Nguyen, SOC analyst';
    for (const b of all('.lang button')) b.setAttribute('aria-pressed', b.id === 'lang-' + l);
  };
  lang(root.dataset.lang);
  for (const l of ['en', 'vi']) $('lang-' + l).onclick = () => { store('lang', l); morph(() => { lang(l); frame(); }); };

  // theme, revealed as a circle from the button
  $('theme').onclick = e => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
    const b = e.currentTarget.getBoundingClientRect(), t = dark ? 'light' : 'dark';
    root.style.setProperty('--x', b.x + b.width / 2 + 'px'); root.style.setProperty('--yy', b.y + b.height / 2 + 'px');
    store('theme', t); root.classList.add('wipe');
    const v = morph(() => { root.dataset.theme = t; });
    v ? v.finished.finally(() => root.classList.remove('wipe')) : root.classList.remove('wipe');
  };

  // attack chain: [name en, name vi, ATT&CK id, state and level with stock rules, level with custom rules]
  const chain = [
    ['Network scan', 'Quét mạng', 'T1046', 'ok', 'L10', 'L10'],
    ['User enumeration', 'Dò tên người dùng', 'T1589.002', 'gap', '', 'L12'],
    ['AS-REP roasting', 'AS-REP roasting', 'T1558.004', 'gap', '', 'L12'],
    ['Password spraying', 'Password spraying', 'T1110.003', 'ok', 'L10', 'L13'],
    ['LDAP + BloodHound', 'LDAP + BloodHound', 'T1087.002', 'part', '', 'L12'],
    ['Kerberoasting', 'Kerberoasting', 'T1558.003', 'gap', '', 'L12'],
    ['Admin password guessing', 'Dò mật khẩu admin', 'T1110.001', 'ok', 'L10', 'L10'],
    ['DCSync', 'DCSync', 'T1003.006', 'gap', '', 'L14'],
    ['Remote execution on DC', 'Thực thi từ xa trên DC', 'T1569.002', 'part', '', 'L13'],
    ['Lateral movement', 'Di chuyển ngang', 'T1021.002', 'part', '', 'L13']
  ];
  const two = (e, v) => `<span class="en">${e}</span><span class="vi">${v}</span>`;
  const label = (s, l) => s === 'gap' ? two('Missed', 'Bỏ sót') : s === 'part' ? two('Partial', 'Một phần') : two('Alert ' + l, 'Cảnh báo ' + l);
  $('chain-l').innerHTML = chain.map(c => `<li data-s="${c[3]}"><i class="dot"></i><span class="n">${two(c[0], c[1])}</span><span class="id">${c[2]}</span><span class="r">${label(c[3], c[4])}</span></li>`).join('');
  const cells = [...$('chain-l').children];
  let touched = false, jobs = [];
  const setChain = on => {
    jobs.forEach(clearTimeout); jobs = [];
    $('chain').dataset.on = on;
    for (const i of [0, 1]) $('ch-' + i).setAttribute('aria-pressed', i === on);
    cells.forEach((li, i) => {
      const c = chain[i], s = on ? 'ok' : c[3];
      jobs.push(setTimeout(() => {
        if (li.dataset.s !== s && !calm) { li.classList.remove('flip'); void li.offsetWidth; li.classList.add('flip'); }
        li.dataset.s = s; li.querySelector('.r').innerHTML = label(s, on ? c[5] : c[4]);
      }, calm ? 0 : i * 110));
    });
  };
  for (const i of [0, 1]) $('ch-' + i).onclick = () => { touched = true; setChain(i); };

  // session replay
  const rows = [...$('rp-l').children];
  let play = [];
  const step = li => {
    li.classList.remove('wait');
    $('rp-d').textContent = li.dataset.d; $('rp-d').className = 'dec d-' + li.dataset.d;
    $('rp-v').textContent = li.dataset.v; $('rp-p').style.left = li.dataset.v + '%';
  };
  const replay = () => {
    play.forEach(clearTimeout);
    if (calm) return rows.forEach(step);
    rows.forEach(r => r.classList.add('wait'));
    play = rows.map((r, i) => setTimeout(step, i ? 600 + i * 1700 : 0, r));
  };
  $('rp-go').onclick = replay;

  // things that start when they come into view
  const once = (els, f, o) => {
    const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); f(e.target); } }, o);
    els.forEach(e => io.observe(e));
  };
  const rv = all('main h2,.intro,.chain,.replay,.proj figure,.how h2,.how .grid>div,#skills h2,.card');
  rv.forEach(e => e.classList.add('rv'));
  all('.how .grid>div').forEach((e, i) => e.style.setProperty('--rd', i * .1 + 's'));
  once([...rv, ...all('.bar,.contact')], e => e.classList.add('in'), {rootMargin: '0px 0px -8% 0px'});
  all('.route.flow').forEach(r => [...r.children].forEach((l, i) => l.style.setProperty('--i', i)));
  if (!calm) {
    once(all('[data-n]'), e => {
      const n = +e.dataset.n, u = e.dataset.u || '', t0 = performance.now();
      const tick = t => { const k = Math.min(1, Math.max(0, (t - t0) / 1300)); e.textContent = Math.round(n * (1 - (1 - k) ** 3)) + u; if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    once([$('chain-l')], () => setTimeout(() => { if (!touched) setChain(1); }, 2200), {threshold: .35});
    once([$('rp-l')], replay, {threshold: .35});
  }

  // hero trains rest while the map is off screen
  const map = document.querySelector('.map');
  if (calm) all('.train').forEach(t => t.remove());
  else new IntersectionObserver(([e]) => e.isIntersecting ? map.unpauseAnimations() : map.pauseAnimations()).observe(map);

  // the train that follows the reader
  const lines = all('.proj').map(p => {
    const rail = document.createElement('div'); rail.className = 'rail'; rail.setAttribute('aria-hidden', 'true');
    rail.innerHTML = '<div class="run"></div><div class="car"></div>'; p.append(rail);
    return {rail, car: rail.lastChild, stops: [...p.querySelectorAll('.found li')]};
  });
  const links = all('.links a'), parts = links.map(a => document.querySelector(a.hash));
  let queued = false, now = -1;
  const frame = () => {
    queued = false;
    const eye = innerHeight * .55, max = root.scrollHeight - innerHeight;
    for (const {rail, car, stops} of lines) {
      const b = rail.getBoundingClientRect(), p = Math.min(1, Math.max(0, (eye - b.top) / b.height));
      rail.style.setProperty('--p', p); rail.style.setProperty('--y', p * b.height + 'px');
      car.style.opacity = p > 0 && p < 1 ? 1 : 0;
      for (const s of stops) s.classList.toggle('on', s.offsetParent !== null && s.getBoundingClientRect().top < eye);
    }
    $('prog').style.setProperty('--p', (max > 0 ? scrollY / max * 100 : 0) + '%');
    let i = parts.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * .4);
    if (max - scrollY < 4) i = parts.length - 1;
    if (i !== now) {
      now = i; links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      const box = links[0].parentNode; if (i >= 0) box.scrollTo({left: links[i].offsetLeft - box.offsetLeft - 60, behavior: calm ? 'auto' : 'smooth'});
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, {passive: true}); addEventListener('resize', ask); frame();

  // image viewer
  for (const a of all('.shot,.gallery a')) a.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); const i = a.querySelector('img');
    $('box-img').src = a.href; $('box-img').alt = $('box-t').textContent = i.alt; $('box').showModal();
  };
  $('box').onclick = () => $('box').close();

  // copy address
  $('copy').onclick = async e => {
    const b = e.currentTarget, old = b.dataset.h || (b.dataset.h = b.innerHTML);
    try { await navigator.clipboard.writeText('nguyentuankietk43@gmail.com'); b.innerHTML = two('Copied', 'Đã sao chép'); }
    catch (x) { b.textContent = 'nguyentuankietk43@gmail.com'; }
    setTimeout(() => { b.innerHTML = old; }, 2000);
  };
}
