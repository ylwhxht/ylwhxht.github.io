(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const root = document.documentElement;
  const text = (zh, en) => root.lang === 'en' ? en : zh;
  const remember = (key, value) => {
    try { localStorage.setItem('xh-' + key, value); } catch (_) {}
  };
  const label = (node, value) => {
    node.setAttribute('aria-label', value);
    node.title = value;
  };
  const nav = $('#nav'), menu = $('#menu'), networks = $('#networks');
  const links = all('#nav a');
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  function menuState(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    label(menu, open ? text('关闭导航', 'Close menu') : text('打开导航', 'Open menu'));
  }
  menu.addEventListener('click', () => menuState(!nav.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) menuState(false);
    if (!networks.contains(e.target)) networks.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (networks.open) { networks.open = false; networks.querySelector('summary').focus(); }
    if (nav.classList.contains('open')) { menuState(false); menu.focus(); }
  });
  document.addEventListener('focusin', e => {
    if (!networks.contains(e.target)) networks.open = false;
    if (!nav.contains(e.target) && !menu.contains(e.target)) menuState(false);
  });
  all('a[href^="http"]').forEach(a => {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });

  // Keep navigation, section progress and deep links in sync.
  let queued = false;
  function progress() {
    queued = false;
    const end = root.scrollHeight - innerHeight;
    $('.progress').style.transform = 'scaleX(' + Math.max(0, Math.min(1, scrollY / Math.max(1, end))) + ')';
    const offset = Math.min(innerHeight * .32, 215);
    let active = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= offset &&
          (index === 0 || section.offsetTop !== sections[index - 1].offsetTop || location.hash === links[index].hash)) active = index;
    });
    if (scrollY >= end - 2) active = sections.length - 1;
    links.forEach((link, index) => {
      if (active === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function queueProgress() {
    if (!queued) { queued = true; requestAnimationFrame(progress); }
  }
  ['scroll', 'resize', 'load'].forEach(name => window.addEventListener(name, queueProgress, { passive: true }));

  const query = $('#query'), filters = all('[data-filter]');
  const papers = all('.paper');
  const normalize = s => s.toLowerCase().normalize('NFKD').replace(/[\s\p{P}\p{M}]/gu,'');
  const index = papers.map(row => {
    const d = row.dataset;
    const words = row.querySelector('h3').textContent + ' ' + row.querySelector('.byline').textContent + ' ' + row.querySelector('.meta').textContent;
    return normalize([words, d.short, d.venue, d.year, d.status, d.alias, d.area === 'embodied' ? '具身智能 embodied AI' : d.area === 'perception' ? '三维感知 3D perception' : '', row.id, row.dataset.first === 'true' ? '第一作者 First author' : '', row.id === 'tpami-survey' ? '恶劣天气 自动驾驶 三维目标检测 综述' : ''].join(' '));
  });
  let filter = 'all';
  function showPapers(next = filter) {
    filter = next;
    const words = query.value.trim().split(/\s+/).map(normalize);
    let count = 0;
    papers.forEach((row, n) => {
      const d = row.dataset;
      const eligible = next === 'all' ||
        (next === 'first' && d.first === 'true') ||
        (next === 'embodied' && d.area === 'embodied') ||
        (next === 'tpami' && d.venue === 'TPAMI' && ['published','accepted'].includes(d.status)) ||
        (next === 'preprint' && d.status === 'preprint');
      row.hidden = !eligible || !words.every(word => index[n].includes(word));
      if (!row.hidden) count++;
    });
    filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === next)));
    $('#results').textContent = text('找到 ' + count + ' 篇论文', count + ' results');
    $('#empty').hidden = count > 0;
    queueProgress();
  }
  function reset() { query.value = ''; showPapers('all'); }
  filters.forEach(btn => btn.addEventListener('click', () => showPapers(btn.dataset.filter)));
  query.addEventListener('input', () => showPapers());
  $('#empty button').addEventListener('click', () => { reset(); query.focus(); });
  all('[data-pick],a[href="#-lwzl"]').forEach(link => link.addEventListener('click', reset));
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target && target.hidden && target.classList.contains('paper')) {
      reset();
      target.scrollIntoView();
    }
    queueProgress();
  });

  const dialog = $('#lightbox');
  if (typeof dialog.showModal === 'function') {
    all('.graphic').forEach(link => link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const img = dialog.querySelector('img');
      img.src = link.href;
      img.alt = link.querySelector('img').alt || link.innerText;
      $('#caption').textContent = link.closest('.paper')?.querySelector('h3').textContent || link.innerText;
      dialog.showModal();
    }));
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = $('#motion');
  let running = !reduced.matches;
  try {
    const pref = localStorage.getItem('xh-motion');
    if (pref === 'off') running = false;
  } catch (_) {}
  const downloads = new Intl.NumberFormat("en-US");
  all('[data-downloads]').forEach(el => {
    if (/^\d+$/.test(el.textContent)) el.textContent = downloads.format(Number(el.textContent));
  });
  const scene = $('.scene'), choices = all('[data-scene]');
  const displays = [];
  let visible = true;
  function syncMotion() {
    for (const {canvas, render} of displays) {
      render.setRunning(running && !canvas.hidden && visible && !document.hidden);
    }
    motion.setAttribute('aria-pressed', String(running));
    label(motion, running ? text('暂停动画','Pause animation') : text('播放动画','Play animation'));
  }
  function settings() {
    const dark = root.dataset.theme === 'dark';
    label($('#theme'), dark ? text('切换为浅色','Use light theme') : text('切换为深色','Use dark theme'));
    label($('#language'), text('Switch to English', '切换为中文'));
    label($('[data-scene=both]'), text('同时显示两个场景','Show both scenes'));
    label($('[data-scene=view]'), text('室内机器人导航','Indoor robot navigation'));
    label($('[data-scene=street]'), text('道路车辆感知','Vehicle perception on the road'));
    label(query, text('搜索论文、作者或年份', 'Search titles, authors or years'));
    query.placeholder = query.title;
    $('meta[name="theme-color"]').content = dark ? '#07101b' : '#f4f8fa';
    displays.forEach(({render}) => render.setTheme(root.dataset.theme));
    menuState(false);
    syncMotion();
    showPapers();
  }
  $('#language').onclick = () => {
    const top = sections.find(section => {
      const {top,bottom} = section.getBoundingClientRect();
      return top <= 110 && bottom > 110;
    });
    const offset = top?.getBoundingClientRect().top;
    root.lang = text('en', 'zh-CN');
    remember('lang', root.lang);
    settings();
    if (top) window.scrollBy({ top: top.getBoundingClientRect().top - offset, behavior: 'instant' });
  };
  $('#theme').onclick = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    remember('theme', root.dataset.theme);
    settings();
  };
  motion.onclick = () => {
    running = !running;
    remember('motion', running ? 'on' : 'off');
    syncMotion();
  };
  document.addEventListener('visibilitychange', syncMotion);
  reduced.addEventListener('change', e => {
    if (e.matches) running = false;
    syncMotion();
  });
  function selectScene(mode) {
    scene.dataset.mode = mode;
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scene === mode)));
    for (const {canvas, render} of displays) {
      canvas.hidden = mode !== 'both' && mode !== canvas.id;
      if (!canvas.hidden) render.refresh();
    }
    syncMotion();
  }
  if (window.ResizeObserver && window.createSpatialScene && window.createPerceptionScene) {
    for (const [id, create] of [['view', window.createSpatialScene], ['street', window.createPerceptionScene]]) {
      const canvas = document.getElementById(id);
      displays.push({canvas, render: create(canvas)});
    }
    choices.forEach(button => button.onclick = () => selectScene(button.dataset.scene));
    motion.hidden = false;
  } else {
    scene.hidden = true;
  }
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncMotion(); });
    watch.observe($('.scene'));
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (!reduced.matches) entry.target.classList.add('arrive');
          reveal.unobserve(entry.target);
        }
      });
    });
    all('.block h2,.paper,.education li,.experience>div,.gallery a').forEach(el => reveal.observe(el));
  }
  settings();
})();
