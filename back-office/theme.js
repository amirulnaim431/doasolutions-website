(() => {
  const root = document.documentElement;
  const key = 'doa-back-office-theme';
  function recall(name) {
    try { return localStorage.getItem(name); } catch { return null; }
  }
  function remember(name,value) {
    try { localStorage.setItem(name,value); } catch {}
  }
  root.dataset.boTheme = recall(key) === 'dark' ? 'dark' : 'light';

  function updateLabels() {
    document.querySelectorAll('button[data-bo-theme]').forEach(button => {
      button.textContent = root.dataset.boTheme === 'dark' ? '☀ Day mode' : '☾ Night mode';
    });
  }
  document.addEventListener('DOMContentLoaded', updateLabels);

  function snapshot() {
    const layer = document.createElement('div');
    layer.className = 'bo-theme-snapshot';
    layer.dataset.boTheme = root.dataset.boTheme;
    layer.setAttribute('aria-hidden','true');
    layer.inert = true;
    layer.style.backgroundColor = getComputedStyle(document.body).backgroundColor;
    const copy = document.createElement('div');
    copy.className = document.body.className;
    if (document.body.dataset.page) copy.dataset.page = document.body.dataset.page;
    copy.style.width = document.documentElement.clientWidth + 'px';
    copy.style.transform = 'translate(' + -scrollX + 'px,' + -scrollY + 'px)';
    for (const child of document.body.children) {
      if (!child.matches('script, .bo-theme-snapshot')) copy.append(child.cloneNode(true));
    }
    copy.querySelectorAll('video,audio,source').forEach(media => {
      media.removeAttribute('src');
      media.removeAttribute('autoplay');
    });
    layer.append(copy);
    root.append(layer);
    const selector = 'canvas, input, textarea, select, .bo-messages, .bo-file-list, .bo-trash-list, .table-wrap, .bo-sidebar';
    const originals = [...document.body.querySelectorAll(selector)];
    const replicas = copy.querySelectorAll(selector);
    originals.forEach((source,i) => {
      const clone = replicas[i];
      if (!clone) return;
      if (source.matches('canvas')) clone.getContext('2d')?.drawImage(source,0,0);
      if (source.matches('input,textarea,select')) {
        if (source.type !== 'file') clone.value = source.value;
        if (source.type === 'checkbox' || source.type === 'radio') clone.checked = source.checked;
      }
      clone.scrollTop = source.scrollTop;
      clone.scrollLeft = source.scrollLeft;
      if (source.matches('.bo-sidebar') && getComputedStyle(source).position === 'sticky') {
        clone.style.transform = 'translateY(' + scrollY + 'px)';
      }
    });
    return layer;
  }

  let activeLayer;
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-bo-theme]');
    if (!button || activeLayer) return;
    const next = root.dataset.boTheme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      root.dataset.boTheme = next;
      remember(key,next);
      updateLabels();
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const edge = Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    const layer = snapshot();
    activeLayer = layer;
    const ring = radius => Array.from({length:64}, (_,i) => {
      const angle = i * Math.PI / 32;
      return (x + radius * Math.cos(angle)).toFixed(2) + 'px ' +
        (y + radius * Math.sin(angle)).toFixed(2) + 'px';
    });
    // The repeated corners and ring start connect the inner hole to the outer polygon.
    const clip = radius => {
      const points = ring(radius);
      return 'polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,' +
        points.join(',') + ',' + points[0] + ',0 0)';
    };
    layer.style.setProperty('--bo-wipe-from',clip(0));
    layer.style.setProperty('--bo-wipe-to',clip(edge + 6));
    layer.classList.add('bo-theme-wiping');
    apply();
    const finish = () => { layer.remove(); if (activeLayer === layer) activeLayer = null; };
    layer.addEventListener('animationend', event => { if (event.target === layer) finish(); });
    setTimeout(finish,1050);
  });
})();
