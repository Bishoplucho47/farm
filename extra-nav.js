/* extra-nav.js - collapsible navigation */
(function (root) {
  'use strict';
  const U = root.App.ui;
  let open = false;
  const menuIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  const closeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  const style = document.createElement('style');
  style.textContent = `
nav.bar{position:fixed!important;left:12px!important;right:auto!important;bottom:calc(14px + var(--sabottom,env(safe-area-inset-bottom)))!important;top:auto!important;width:auto!important;max-width:calc(100vw - 24px)!important;background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0!important;display:flex!important;flex-direction:column-reverse!important;align-items:flex-start!important;justify-content:flex-start!important;gap:6px!important;z-index:35!important;border-radius:0!important;overflow:visible!important}
nav.bar .navlinks{display:none;flex-direction:column;gap:6px;max-height:calc(100vh - 100px - var(--sabottom,env(safe-area-inset-bottom)));overflow-y:auto;overscroll-behavior:contain}
nav.bar.open .navlinks{display:flex}
nav.bar .navlinks a{display:flex!important;flex-direction:row!important;background:var(--card)!important;color:var(--tx)!important;border-radius:10px!important;padding:10px 16px 10px 12px!important;min-height:48px!important;box-shadow:0 2px 10px rgba(0,0,0,.22)!important;align-items:center!important;justify-content:flex-start!important;gap:10px!important;font-size:.95rem!important;font-weight:700!important;text-decoration:none!important;flex:0 0 auto!important;width:auto!important;transform:none!important;transition:none!important}
nav.bar .navlinks a.on{background:var(--g)!important;color:#fff!important}
nav.bar .navlinks a .ic{font-size:1.2rem!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;width:1.4em!important;height:1.4em!important}
nav.bar .navtoggle{width:60px;height:60px;min-height:60px;border-radius:6px;background:var(--g);color:#fff;border:0;box-shadow:0 4px 14px rgba(0,0,0,.3);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;flex:0 0 auto;padding:0;font:700 .65rem system-ui;line-height:1}
nav.bar .navtoggle svg{width:24px;height:24px;display:block}
nav.bar .navtoggle:active{background:var(--g2)}
nav.bar .navtoggle:focus-visible,nav.bar .navlinks a:focus-visible{outline:3px solid #f0a500;outline-offset:2px}
@media(min-width:760px){nav.bar{left:auto!important;right:14px!important;bottom:calc(14px + var(--sabottom,env(safe-area-inset-bottom)))!important;align-items:flex-end!important}}
@media print{nav.bar{display:none!important}}`;
  document.head.appendChild(style);

  function updateNav(nav) {
    nav.classList.toggle('open', open);
    const button = nav.querySelector('.navtoggle');
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    button.innerHTML = (open ? closeIcon : menuIcon) + '<span>' + (open ? 'Close' : 'Menu') + '</span>';
  }

  function closeNav(restoreFocus) {
    open = false;
    const nav = document.querySelector('nav.bar');
    if (!nav || !nav.querySelector('.navtoggle')) return;
    updateNav(nav);
    if (restoreFocus) nav.querySelector('.navtoggle').focus();
  }

  function wrapNav() {
    const nav = document.querySelector('nav.bar');
    if (!nav || nav.querySelector('.navtoggle')) return;
    const links = document.createElement('div');
    links.className = 'navlinks';
    links.id = 'navigation-links';
    while (nav.firstChild) links.appendChild(nav.firstChild);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'navtoggle';
    button.setAttribute('aria-controls', links.id);
    button.addEventListener('click', function () { open = !open; updateNav(nav); });
    nav.appendChild(button);
    nav.appendChild(links);
    links.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeNav(false);
    });
    updateNav(nav);
  }

  document.addEventListener('click', function (event) {
    if (!open) return;
    const nav = document.querySelector('nav.bar');
    if (nav && !nav.contains(event.target)) closeNav(false);
  }, true);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && open) closeNav(true);
  });
  root.addEventListener('hashchange', function () { closeNav(false); });

  const render = U.render;
  U.render = function () {
    const result = render.apply(this, arguments);
    wrapNav();
    return result;
  };
})(window);
