(function () {
  'use strict';

  var svgAttrs = 'viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';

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
    '#nf-site-footer .nf-social svg{width:20px;height:20px;display:block}',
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
              '<a href="https://www.facebook.com/profile.php?id=61587433270353" target="_blank" rel="noopener noreferrer" class="nf-social" aria-label="Nedhub on Facebook"><svg ' + svgAttrs + '><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></a>' +
              '<a href="https://www.instagram.com/nedhubgh?igsh=cHRkbjl6anpzZGsz" target="_blank" rel="noopener noreferrer" class="nf-social" aria-label="Nedhub on Instagram"><svg ' + svgAttrs + '><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a>' +
              '<a href="https://www.linkedin.com/company/hr-klinic/" target="_blank" rel="noopener noreferrer" class="nf-social" aria-label="Nedhub on LinkedIn"><svg ' + svgAttrs + '><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg></a>' +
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
