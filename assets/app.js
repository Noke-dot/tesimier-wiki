
(() => {
  if (window === window.top && /^https?:$/.test(location.protocol)) {
    const root = new URL('../', new URL(document.body.dataset.searchIndex, location.href));
    const frame = document.createElement('iframe');
    frame.title = '忒斯弥尔 Wiki 阅读区';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;display:block';

    function isWikiPage(url) {
      if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return false;
      const path = url.pathname.slice(root.pathname.length);
      return path === '' || path === 'index.html' ||
        (path.startsWith('pages/') && (path.endsWith('/') || path.endsWith('/index.html')));
    }

    function readingUrl() {
      const current = new URL(location.href);
      const saved = history.state?.wikiPage;
      const restored = saved && current.href === root.href ? new URL(saved, root) : current;
      const url = isWikiPage(restored) ? restored : new URL(root);
      if (url.pathname.endsWith('/')) url.pathname += 'index.html';
      return url;
    }

    const first = readingUrl();
    // 旧书签先解析出词条和章节，再将地址栏统一到项目首页。
    const stylesheet = document.querySelector('link[rel="stylesheet"]');
    stylesheet.href = stylesheet.href;
    history.replaceState({wikiPage:first.href}, '', root);
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      if (!doc) return;
      document.title = doc.title;
      doc.addEventListener('click', event => {
        const link = event.target.closest('a[href]');
        if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
            event.shiftKey || event.altKey || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
        const url = new URL(link.href);
        if (!isWikiPage(url)) {
          link.target = '_top';
          return;
        }
        event.preventDefault();
        if (url.pathname.endsWith('/')) url.pathname += 'index.html';
        if (history.state?.wikiPage !== url.href) history.pushState({wikiPage:url.href}, '', root);
        frame.contentWindow.location.replace(url);
      });
    });
    window.addEventListener('popstate', () => {
      const url = readingUrl();
      if (frame.contentWindow.location.href !== url.href) frame.contentWindow.location.replace(url);
    });
    frame.src = first.href;
    document.body.replaceChildren(frame);
    return;
  }
  const tocToggle = document.querySelector('[data-toc-toggle]');
  const pageToc = document.querySelector('[data-page-toc]');
  const setTocOpen = open => {
    document.body.classList.toggle('toc-open', open);
    if (tocToggle) tocToggle.setAttribute('aria-expanded', String(open));
  };
  if (tocToggle && pageToc) {
    tocToggle.hidden = false;
    tocToggle.style.removeProperty('display');
    tocToggle.addEventListener('click', () => setTocOpen(true));
    document.querySelectorAll('[data-toc-close]').forEach(button => {
      button.hidden = false;
      button.style.removeProperty('display');
      button.addEventListener('click', () => setTocOpen(false));
    });
    pageToc.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setTocOpen(false)));
    document.addEventListener('keydown', event => { if (event.key === 'Escape') setTocOpen(false); });
  }
  const input = document.querySelector('[data-search-input]');
  const results = document.querySelector('[data-search-results]');
  if (!input || !results) return;
  let index = [];
  fetch(document.body.dataset.searchIndex).then(r => r.json()).then(data => { index = data; });
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { results.hidden = true; results.innerHTML = ''; return; }
    const matches = index.filter(item => `${item.title} ${item.text}`.toLowerCase().includes(q)).slice(0, 12);
    const indexUrl = new URL(document.body.dataset.searchIndex, window.location.href);
    const siteBase = new URL('../', indexUrl);
    results.innerHTML = matches.length ? matches.map(item => `<a href="${new URL(item.path, siteBase).href}"><strong>${item.title}</strong><small>${item.text.slice(0, 90)}</small></a>`).join('') : '<span class="no-results">没有找到匹配词条</span>';
    results.hidden = false;
  });
  document.addEventListener('click', event => { if (!results.contains(event.target) && event.target !== input) results.hidden = true; });
})();
