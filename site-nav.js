(function () {
  'use strict';

  function injectFont() {
    if (document.querySelector('link[data-nh-font="manrope"]')) return;
    var links = document.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      if (links[i].href && links[i].href.indexOf('Manrope') !== -1) return;
    }
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;700;800&display=swap';
    link.setAttribute('data-nh-font', 'manrope');
    if (document.head) document.head.appendChild(link);
  }

  var css = [
    'body{margin:0}',
    'html,body{overflow-x:hidden}',
    '#nh-site-nav.nh-top,#nh-site-nav.nh-top *{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}',
    '#nh-site-nav.nh-top{background:#ffffff;border-bottom:1px solid #dde3ec;position:sticky;top:0;z-index:1001;backdrop-filter:saturate(180%) blur(8px);font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-size:16px;font-weight:400;line-height:1.5;letter-spacing:normal;text-transform:none;box-sizing:border-box;color:#0B132B;width:100%;margin:0;padding:0}',
    '#nh-site-nav.nh-top *,#nh-site-nav.nh-top *::before,#nh-site-nav.nh-top *::after{box-sizing:border-box}',
    '#nh-site-nav .nh-wrap{display:flex;align-items:center;justify-content:space-between;gap:20px;min-height:76px;max-width:1120px;margin:0 auto;padding:0 24px;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-size:16px;font-weight:400;line-height:1.5;letter-spacing:normal;text-transform:none;color:#0B132B}',
    '#nh-site-nav .nh-logo{display:block;text-decoration:none}',
    '#nh-site-nav .nh-logo img{height:40px;display:block;max-width:100%;font-family:"Manrope","Segoe UI",Tahoma,sans-serif}',
    '#nh-site-nav .nh-nav{display:flex;gap:20px;align-items:center;flex-wrap:wrap;justify-content:flex-end;margin:0;padding:0;list-style:none}',
    '#nh-site-nav .nh-link{text-decoration:none!important;font-weight:600;font-size:15px;color:#0B132B!important;padding:6px 2px;border-bottom:2px solid transparent;transition:color .2s,border-color .2s;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;line-height:1.5;letter-spacing:normal;text-transform:none}',
    '#nh-site-nav .nh-link:hover{color:#E56A00!important}',
    '#nh-site-nav .nh-link.nh-cur{color:#0B132B!important;border-bottom-color:#F77F00!important}',
    '#nh-site-nav .nh-menu-btn{display:none;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;min-height:44px;background:transparent;border:none;cursor:pointer;padding:0;color:#0B132B;border-radius:6px;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-size:15px;line-height:1.5;letter-spacing:normal;text-transform:none}',
    '#nh-site-nav .nh-menu-btn:focus-visible{outline:3px solid #F77F00;outline-offset:2px}',
    '#nh-site-nav .nh-burger{display:block;width:22px;height:16px;position:relative}',
    '#nh-site-nav .nh-bar{position:absolute;left:0;width:100%;height:2px;background:#0B132B;border-radius:2px;transition:transform .18s ease,opacity .18s ease,top .18s ease}',
    '#nh-site-nav .nh-bar1{top:0}',
    '#nh-site-nav .nh-bar2{top:7px}',
    '#nh-site-nav .nh-bar3{top:14px}',
    '#nh-site-nav .nh-menu-btn.nh-open .nh-bar1{top:7px;transform:rotate(45deg)}',
    '#nh-site-nav .nh-menu-btn.nh-open .nh-bar2{opacity:0}',
    '#nh-site-nav .nh-menu-btn.nh-open .nh-bar3{top:7px;transform:rotate(-45deg)}',
    '#nh-site-nav .nh-panel{position:absolute;top:100%;left:0;right:0;background:#ffffff;border-bottom:1px solid #dde3ec;box-shadow:0 8px 24px rgba(0,0,0,.12);opacity:0;transform:translateY(-8px);visibility:hidden;pointer-events:none;transition:opacity .18s ease,transform .18s ease,visibility .18s ease;max-height:calc(100vh - 76px);overflow-y:auto;z-index:1;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-size:17px;font-weight:600;line-height:1.5;letter-spacing:normal;text-transform:none;color:#0B132B}',
    '#nh-site-nav .nh-panel.nh-open{opacity:1;transform:none;visibility:visible;pointer-events:auto}',
    '#nh-site-nav .nh-panel-list{list-style:none;margin:0;padding:0}',
    '#nh-site-nav .nh-panel-list li{list-style:none;margin:0;padding:0}',
    '#nh-site-nav .nh-panel-link{display:flex;align-items:center;min-height:48px;padding:0 16px;border-left:4px solid transparent;font-size:17px;font-weight:600;color:#0B132B;text-decoration:none;border-bottom:1px solid #dde3ec;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;line-height:1.5;letter-spacing:normal;text-transform:none}',
    '#nh-site-nav .nh-panel-link:last-child{border-bottom:none}',
    '#nh-site-nav .nh-panel-link.nh-cur{border-left-color:#F77F00;font-weight:700}',
    '#nh-site-nav .nh-panel-link:hover{background:#f5f7fa}',
    '#nh-site-nav .nh-platform-btn{display:block;margin:12px 16px;padding:14px 16px;background:#F77F00;color:#0B132B;font-weight:700;font-size:16px;text-align:center;text-decoration:none;border-radius:8px;min-height:48px;line-height:20px;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;letter-spacing:normal;text-transform:none}',
    '#nh-site-nav .nh-panel ul,#nh-site-nav .nh-panel p,#nh-site-nav .nh-panel h4{list-style:none;margin:0;padding:0;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;line-height:1.5;letter-spacing:normal;text-transform:none}',
    'body.nh-menu-open{overflow:hidden}',
    '@media (prefers-reduced-motion: reduce){#nh-site-nav .nh-panel{transition:none;transform:none}#nh-site-nav .nh-bar{transition:none}}',
    '@media (max-width:820px){#nh-site-nav .nh-top .nh-wrap{flex-wrap:wrap;padding-top:10px;padding-bottom:10px;min-height:auto}#nh-site-nav .nh-nav{display:none}#nh-site-nav .nh-menu-btn{display:inline-flex}#nh-site-nav .nh-panel{display:block}}',
    '@media (min-width:821px){#nh-site-nav .nh-menu-btn{display:none}#nh-site-nav .nh-panel{display:none}}'
  ].join('');

  var servicePages = { 'recruitment.html':1, 'outsourcing.html':1, 'training.html':1, 'career-coaching.html':1, 'data-analytics.html':1 };

  var current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (servicePages[current]) current = 'services.html';

  var links = [
    ['index.html', 'Home'],
    ['about.html', 'About Us'],
    ['services.html', 'Services'],
    ['careers.html', 'Careers'],
    ['cv-templates.html', 'CV Templates'],
    ['contact.html', 'Contact'],
    ['digital-services.html', 'Digital Services App']
  ];

  function linkHtml(pair, cls) {
    var cur = pair[0] === current ? ' nh-cur' : '';
    var aria = pair[0] === current ? ' aria-current="page"' : '';
    return '<a href="/' + pair[0] + '" class="' + cls + cur + '" data-nh="' + pair[0] + '"' + aria + '>' + pair[1] + '</a>';
  }

  var header = document.createElement('header');
  header.className = 'nh-top nh-header';
  header.id = 'nh-site-nav';

  var navLinks = links.map(function (pair) { return linkHtml(pair, 'nh-link'); }).join('');
  var panelLinks = links.map(function (pair) { return '<li>' + linkHtml(pair, 'nh-panel-link') + '</li>'; }).join('');

  header.innerHTML =
    '<div class="nh-wrap">' +
      '<a href="/index.html" class="nh-logo" aria-label="Nedhub Ghana home"><img src="/Nedhublogo.PNG" alt="Nedhub Ghana"></a>' +
      '<button type="button" class="nh-menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="nh-menu-panel">' +
        '<span class="nh-burger" aria-hidden="true">' +
          '<span class="nh-bar nh-bar1"></span>' +
          '<span class="nh-bar nh-bar2"></span>' +
          '<span class="nh-bar nh-bar3"></span>' +
        '</span>' +
      '</button>' +
      '<nav class="nh-nav" aria-label="Main">' + navLinks + '</nav>' +
    '</div>' +
    '<nav id="nh-menu-panel" class="nh-panel" aria-label="Mobile menu">' +
      '<ul class="nh-panel-list">' + panelLinks + '</ul>' +
      '<a class="nh-platform-btn" href="https://app.nedhubgh.com">Open the platform</a>' +
    '</nav>';

  var btn = header.querySelector('.nh-menu-btn');
  var panel = header.querySelector('.nh-panel');

  function setMaxHeight() {
    panel.style.maxHeight = (window.innerHeight - header.offsetHeight) + 'px';
  }

  function openMenu() {
    btn.classList.add('nh-open');
    panel.classList.add('nh-open');
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close menu');
    document.body.classList.add('nh-menu-open');
    setMaxHeight();
  }

  function closeMenu(returnFocus) {
    btn.classList.remove('nh-open');
    panel.classList.remove('nh-open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('nh-menu-open');
    if (returnFocus) btn.focus();
  }

  btn.addEventListener('click', function () {
    if (panel.classList.contains('nh-open')) closeMenu(false);
    else openMenu();
  });

  panel.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { closeMenu(false); });
  });

  document.addEventListener('click', function (e) {
    if (panel.classList.contains('nh-open') && !header.contains(e.target)) {
      closeMenu(false);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel.classList.contains('nh-open')) {
      closeMenu(true);
    }
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 820 && panel.classList.contains('nh-open')) {
      closeMenu(false);
    }
    setMaxHeight();
  });

  var style = document.createElement('style');
  style.textContent = css;

  function inject() {
    injectFont();
    if (document.head) document.head.appendChild(style);
    if (document.body) document.body.insertBefore(header, document.body.firstChild);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
