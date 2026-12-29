(() => {
  document.getElementById('y').textContent = new Date().getFullYear();

  // Keep direct, offline previews usable alongside clean URLs on the server.
  if (location.protocol === 'file:') {
    for (const link of document.links) {
      const slug = link.getAttribute('href');
      if (slug === './') link.href = 'index.html';
      else if (/^[a-z0-9]+$/.test(slug)) link.href = slug + '.html';
    }
  }

  const pager = document.querySelector('.pager');
  if (!pager) return;
  const menus = document.getElementById('menus');
  const tools = document.getElementById('tools');
  const chooser = document.querySelector('.switch');
  const prev = document.getElementById('prevPage');
  const next = document.getElementById('nextPage');
  const counter = document.getElementById('pageNum');
  const items = Array.from(menus.children);
  const perPage = 10;
  const total = Math.max(1, Math.ceil(items.length / perPage));
  const key = 'catalog:' + location.pathname;
  let page = 1;

  // Native lazy loading can still fetch off-page icons before the pager runs.
  function loadIcons(container) {
    for (const img of container.querySelectorAll('img[data-src]')) {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    }
  }

  function render(value, showTools) {
    page = Math.max(1, Math.min(total, Number.isInteger(value) ? value : 1));
    menus.hidden = showTools;
    items.forEach((item, index) => {
      item.hidden = Math.floor(index / perPage) !== page - 1;
      if (!showTools && !item.hidden) loadIcons(item);
    });
    pager.hidden = showTools || total < 2;
    counter.textContent = page + '/' + total;
    prev.disabled = page === 1;
    next.disabled = page === total;
    if (tools) {
      tools.hidden = !showTools;
      if (showTools) loadIcons(tools);
      chooser.children[0].setAttribute('aria-pressed', String(!showTools));
      chooser.children[1].setAttribute('aria-pressed', String(showTools));
    }
    try {
      sessionStorage.setItem(key, JSON.stringify({page, showTools}));
    } catch { /* The URL still works if storage is disabled. */ }
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    let saved;
    if (!params.has('page') && !params.has('view')) {
      saved = history.state;
      if (!saved) {
        try { saved = JSON.parse(sessionStorage.getItem(key)); } catch {}
      }
    }
    const showTools = !!tools && (saved?.showTools === true || params.get('view') === 'tools');
    render(saved?.page ?? Number(params.get('page')), showTools);
    history.replaceState({page, showTools}, '');
  }

  function navigate(target, showTools = false) {
    const url = new URL(location.href);
    url.searchParams.set('page', target);
    if (showTools) url.searchParams.set('view', 'tools');
    else url.searchParams.delete('view');
    history.pushState({page: target, showTools}, '', url);
    render(target, showTools);
    window.scrollTo(0, 0);
  }

  prev.addEventListener('click', () => navigate(page - 1));
  next.addEventListener('click', () => navigate(page + 1));
  if (tools) {
    tools.querySelector('h2').hidden = true;
    chooser.hidden = false;
    chooser.children[0].querySelector('span').textContent = items.length;
    chooser.children[1].querySelector('span').textContent = tools.querySelectorAll('.item').length;
    chooser.children[0].addEventListener('click', () => {
      if (menus.hidden) navigate(page);
    });
    chooser.children[1].addEventListener('click', () => {
      if (tools.hidden) navigate(page, true);
    });
  }
  window.addEventListener('popstate', restore);
  restore();
})();
