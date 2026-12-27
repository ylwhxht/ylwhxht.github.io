// One clock for both 3D views. Only the scan across the boundary needs two renders.
window.createSceneLoop = function (canvas) {
  const output = canvas.getContext('2d');
  const buffer = document.createElement('canvas');
  const g = buffer.getContext('2d');
  if (!output || !g || !window.createSpatialScene || !window.createPerceptionScene) return null;
  const views = [window.createSpatialScene(g), window.createPerceptionScene(g)];
  const interval = 8.4, overlap = 1.2;
  let clock = overlap, theme = document.documentElement.dataset.theme;
  let frame, running = false, last, scale, width, height;
  const masks = [];

  function resize() {
    const density = Math.min(2, Math.max(window.devicePixelRatio || 1, canvas.clientWidth < 450 ? 1.6 : 1));
    const w = Math.round(canvas.clientWidth * density);
    const h = Math.round(canvas.clientHeight * density);
    if (!w || !h || (width === w && height === h)) return;
    width = canvas.width = buffer.width = w;
    height = canvas.height = buffer.height = h;
    scale = Math.min(w / 620, h / 425);
    g.setTransform(w, 0, 0, h, 0, 0);
    for (const [i, [inside, outside]] of [[.39, .59], [.32, .499]].entries()) {
      const mask = g.createRadialGradient(.5, .5, inside, .5, .5, outside);
      mask.addColorStop(0, '#000');
      mask.addColorStop(.55, i ? '#000a' : '#000c');
      mask.addColorStop(1, '#0000');
      masks[i] = mask;
    }
    draw();
  }

  // An oblique section through the projected points. Points near the plane
  // lift off their surfaces and settle back as the next scan takes shape.
  function slice(cut, incoming) {
    const extent = (width + height) / scale + 100;
    g.setTransform(scale, 0, -.18 * scale, scale, cut + .09 * height, 0);
    const edge = incoming ? -1 : 1;
    const fade = g.createLinearGradient(-23 * edge, 0, 26 * edge, 0);
    fade.addColorStop(0, '#0000');
    fade.addColorStop(1, '#000');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = fade;
    g.fillRect(-extent, 0, extent * 2, height / scale);
    const glow = g.createLinearGradient(0, 0, edge * 73, 0);
    glow.addColorStop(0, theme === 'light' ? '#008992' : '#a9fff3');
    glow.addColorStop(1, '#53e2ff00');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = glow;
    g.fillRect(-extent, 0, extent * 2, height / scale);
  }

  function project(index, time, cut, incoming) {
    g.save();
    g.resetTransform();
    g.clearRect(0, 0, width, height);
    const seam = cut === undefined ? null : (cut - width / 2) / scale;
    function scatter(u, v, yOrigin, size, seed) {
      const offset = u + .18 * (v + yOrigin) - seam;
      if (Math.abs(offset) >= 64) return false;
      const drift = (1 - Math.abs(offset) / 64) ** 2;
      const rise = drift * (20 + seed % 119);
      g.fillRect(u + drift * (seed % 43 - 21), v - rise, size * 1.5, size * 1.5);
      return true;
    }
    views[index](time, theme, scale, seam === null ? null : scatter);
    g.setTransform(width, 0, 0, height, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = masks[index];
    g.fillRect(0, 0, 1, 1);
    if (seam !== null) slice(cut, incoming);
    g.restore();
    output.drawImage(buffer, 0, 0);
  }

  function draw() {
    if (!width) return;
    const i = Math.floor(clock / interval), t = clock % interval;
    output.clearRect(0, 0, width, height);
    if (t >= overlap) {
      project(i, t);
      return;
    }
    const progress = t / overlap;
    const pad = .09 * height + 80 * scale;
    const cut = (width + 2 * pad) * (.5 - .5 * Math.cos(Math.PI * progress)) - pad;
    project(1 - i, interval + t, cut, false);
    project(i, t, cut, true);
    output.save();
    output.setTransform(scale, 0, -.18 * scale, scale, cut + .09 * height, 0);
    const h = height / scale;
    const trail = output.createLinearGradient(0, 0, 0, h);
    trail.addColorStop(0, '#00cbff00');
    trail.addColorStop(.51, theme === 'light' ? '#00749a' : '#aefff9');
    trail.addColorStop(1, '#00cbff00');
    output.fillStyle = trail;
    output.globalAlpha = .82 * Math.sin(Math.PI * progress);
    output.fillRect(-.6, 0, 1.2, h);
    for (let k = 0; k < 148; k++) {
      const f = (k * .618034 + progress * 2) % 1;
      const y = h * ((k * .3917) % 1);
      output.fillRect((f - .5) * (16 + k % 47), y, k % 4 === 0 ? 4 : 1.4, 1.2);
    }
    output.restore();
  }

  function step(time) {
    if (!running) return;
    if (time - last >= 1000 / 30 - 1) {
      clock = (clock + Math.min(.15, (time - last) / 1000)) % (2 * interval);
      last = time;
      draw();
    }
    frame = requestAnimationFrame(step);
  }
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  return {
    setRunning(on) {
      if (running === on) return;
      running = on;
      if (!on) cancelAnimationFrame(frame);
      else {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    },
    setTheme(value) {
      if (theme === value) return;
      theme = value;
      draw();
    }
  };
};
