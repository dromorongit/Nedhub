(function () {
  'use strict';

  var fbPath = 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z';
  var igPath = 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077';
  var liPath = 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z';

  var css = [
    'body{margin:0}',
    '#nf-site-footer.nf-footer,#nf-site-footer.nf-footer *{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}',
    '#nf-site-footer.nf-footer{background:#0B132B;color:#d3dbea;padding:72px 0 32px;font-size:15px;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-weight:400;line-height:1.5;letter-spacing:normal;text-transform:none;box-sizing:border-box;width:100%;margin:0;overflow-x:hidden}',
    '#nf-site-footer.nf-footer *,#nf-site-footer.nf-footer *::before,#nf-site-footer.nf-footer *::after{box-sizing:border-box}',
    '#nf-site-footer .nf-wrap{max-width:1120px;margin:0 auto;padding:0 24px;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-size:15px;font-weight:400;line-height:1.5;letter-spacing:normal;text-transform:none;color:#d3dbea}',
    '#nf-site-footer .nf-grid{display:grid;grid-template-columns:1.4fr 1fr 1fr 1.2fr;gap:40px}',
    '#nf-site-footer .nf-chip{background:#ffffff;padding:8px 12px;border-radius:10px;display:inline-block;margin-bottom:16px}',
    '#nf-site-footer .nf-chip img{height:48px;width:auto;max-width:180px;display:block}',
    '#nf-site-footer h4{color:#ffffff;margin:0 0 14px;font-size:16px;font-weight:700;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;line-height:1.5;letter-spacing:normal;text-transform:none}',
    '#nf-site-footer p{color:#d3dbea;max-width:34ch;margin:0;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-size:15px;font-weight:400;line-height:1.5;letter-spacing:normal;text-transform:none}',
    '#nf-site-footer ul{list-style:none;margin:0;padding:0}',
    '#nf-site-footer li{margin:0 0 8px;color:#d3dbea;list-style:none;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-size:15px;font-weight:400;line-height:1.5;letter-spacing:normal;text-transform:none}',
    '#nf-site-footer a{color:#d3dbea;text-decoration:none;transition:color .2s;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-size:15px;font-weight:400;line-height:1.5;letter-spacing:normal;text-transform:none}',
    '#nf-site-footer a:hover{color:#F77F00}',
    '#nf-site-footer .nf-social{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border:1.5px solid #5b6a8c;border-radius:50%;background:transparent;color:#ffffff;text-decoration:none;transition:background-color 150ms,border-color 150ms,color 150ms;font-family:"Manrope","Segoe UI",Tahoma,sans-serif}',
    '#nf-site-footer .nf-social svg{width:20px;height:20px;fill:currentColor;display:block}',
    '#nf-site-footer .nf-social:hover,#nf-site-footer .nf-social:focus-visible{background:#F77F00;border-color:#F77F00;color:#0B132B;outline:none}',
    '#nf-site-footer .nf-social:focus-visible{outline:3px solid #F77F00;outline-offset:3px}',
    '#nf-site-footer .nf-socials{display:flex;gap:12px;flex-wrap:wrap;margin:0;padding:0;list-style:none}',
    '#nf-site-footer .nf-legal{border-top:1px solid #33416b;margin-top:44px;padding-top:22px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font-size:14px;color:#d3dbea;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;line-height:1.5;letter-spacing:normal;text-transform:none}',
    '#nf-site-footer .nf-credit{text-align:center;padding:22px 16px 10px;margin:0}',
    '#nf-site-footer .nf-credit a{text-decoration:none;display:inline-flex;flex-direction:column;align-items:center;gap:10px;color:#d3dbea;font-family:"Manrope","Segoe UI",Tahoma,sans-serif;font-size:14px;font-weight:500;line-height:1.5;letter-spacing:normal;text-transform:none}',
    '#nf-site-footer .nf-credit a:hover{color:#F77F00}',
    '#nf-site-footer .nf-credit-logo{height:36px;width:auto;border-radius:4px;display:block}',
    '#nf-site-footer .nf-credit-text{margin:0;font-size:14px!important;letter-spacing:0.08em;color:#d3dbea;font-weight:500}',
    '#nf-site-footer .nf-credit a:hover .nf-credit-text{color:#F77F00}',
    '@media(max-width:900px){#nf-site-footer .nf-grid{grid-template-columns:1fr 1fr}}',
    '@media(max-width:560px){#nf-site-footer .nf-grid{grid-template-columns:1fr}}',
    '@media(prefers-reduced-motion:reduce){#nf-site-footer a,#nf-site-footer .nf-credit a,#nf-site-footer .nf-social{transition:none!important}}'
  ].join('');

  var footerHtml =
    '<footer class="nf-footer" id="nf-site-footer">' +
      '<div class="nf-wrap">' +
        '<div class="nf-grid">' +
          '<div class="nf-brand">' +
            '<div class="nf-chip"><img src="/Nedhubsymbol.PNG" alt="Nedhub Ghana"></div>' +
            '<p>Empowering businesses with innovative, data-driven corporate solutions for sustainable growth and success.</p>' +
          '</div>' +
          '<div class="nf-links"><h4>Quick links</h4><ul>' +
            '<li><a href="/index.html">Home</a></li>' +
            '<li><a href="/about.html">About Us</a></li>' +
            '<li><a href="/services.html">Services</a></li>' +
            '<li><a href="/careers.html">Careers</a></li>' +
            '<li><a href="/cv-templates.html">CV Templates</a></li>' +
            '<li><a href="/contact.html">Contact</a></li>' +
          '</ul></div>' +
          '<div class="nf-services"><h4>Our services</h4><ul>' +
            '<li><a href="/recruitment.html">Recruitment</a></li>' +
            '<li><a href="/training.html">Training</a></li>' +
            '<li><a href="/data-analytics.html">Data Analytics</a></li>' +
            '<li><a href="/digital-services.html">Digital Services</a></li>' +
          '</ul></div>' +
          '<div class="nf-contact"><h4>Contact us</h4><ul>' +
            '<li>Phone: <a href="tel:+233271177321">+233 271 177 321</a></li>' +
            '<li>WhatsApp: <a href="https://wa.me/233506288940/">+233 50 628 8940</a></li>' +
            '<li>Roman Ridge, Accra, Ghana</li>' +
            '<li><div class="nf-socials">' +
              '<a href="https://www.facebook.com/profile.php?id=61587433270353" target="_blank" rel="noopener noreferrer" class="nf-social" aria-label="Nedhub on Facebook"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="' + fbPath + '"/></svg></a>' +
              '<a href="https://www.instagram.com/nedhubgh?igsh=cHRkbjl6anpzZGsz" target="_blank" rel="noopener noreferrer" class="nf-social" aria-label="Nedhub on Instagram"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="' + igPath + '"/></svg></a>' +
              '<a href="https://www.linkedin.com/company/hr-klinic/" target="_blank" rel="noopener noreferrer" class="nf-social" aria-label="Nedhub on LinkedIn"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="' + liPath + '"/></svg></a>' +
            '</div></li>' +
          '</ul></div>' +
        '</div>' +
        '<div class="nf-legal">' +
          '<span>© 2026 Nedhub Ghana. All rights reserved.</span>' +
          '<span><a href="#">Privacy Policy</a> | <a href="#">Terms of Service</a> | <a href="#">Cookie Policy</a></span>' +
        '</div>' +
        '<div class="nf-credit">' +
          '<a href="https://www.dromornarh.com/" target="_blank" rel="noopener noreferrer">' +
            '<img src="/assets/images/dhronetechlogo.jpg" alt="DhroneTech Solutions" class="nf-credit-logo">' +
            '<p class="nf-credit-text">Developed by Dromor Narh for DhroneTech Solutions</p>' +
          '</a>' +
        '</div>' +
      '</div>' +
    '</footer>';

  var style = document.createElement('style');
  style.textContent = css;

  var wrap = document.createElement('div');
  wrap.innerHTML = footerHtml;
  var footer = wrap.querySelector('.nf-footer');

  function inject() {
    if (document.head) document.head.appendChild(style);
    if (document.body) {
      document.querySelectorAll('noscript').forEach(function (ns) {
        if (ns.firstElementChild && ns.firstElementChild.tagName === 'FOOTER') {
          ns.remove();
        }
      });
      document.body.appendChild(footer);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
