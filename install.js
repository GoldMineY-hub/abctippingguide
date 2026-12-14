/* ABC Tipping Guide: "Save to your phone" prompt.
   - Shows once per visit at a useful moment: after the first calculation
     (calculator) or halfway through a guide.
   - Android / Chrome / Edge: real "Install app" button.
   - iPhone / iPad: 3 simple steps (Share > Add to Home Screen).
   - Desktop without install support: bookmark tip (Ctrl+D / Cmd+D).
   - "Not now" hides it for 7 days. Never shown inside the installed app.
   - Other scripts can open it with window.abcInstall.open().          */
(function () {
  'use strict';
  var KEY_SNOOZE = 'abc_install_snooze';
  var KEY_DONE = 'abc_installed';
  var SNOOZE_DAYS = 7;
  var deferred = null;
  var shownThisVisit = false;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function session(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var isMobile = isIOS || isAndroid || /Mobi/i.test(ua);
  var isMac = /Mac/.test(navigator.platform || ua);

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function snoozed() {
    var t = parseInt(store(KEY_SNOOZE) || '0', 10);
    return t && Date.now() - t < SNOOZE_DAYS * 864e5;
  }
  function allowedAuto() {
    return !isStandalone() && store(KEY_DONE) !== '1' && !snoozed() && !shownThisVisit && session('abc_install_seen') !== '1';
  }

  // Register the offline service worker on every page (needed to install from any page)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    var btn = document.getElementById('pwaInstallBtn');
    if (btn) btn.style.display = 'inline-flex';
  });
  window.addEventListener('appinstalled', function () {
    store(KEY_DONE, '1');
    deferred = null;
    close();
    var btn = document.getElementById('pwaInstallBtn');
    if (btn) btn.style.display = 'none';
  });

  // ---------- UI ----------
  var css = '' +
    '.abc-inst{position:fixed;left:50%;bottom:14px;transform:translate(-50%,24px);opacity:0;z-index:400;width:calc(100% - 24px);max-width:440px;' +
    'background:#fff;color:#1a1a2e;border-radius:18px;box-shadow:0 18px 50px rgba(0,30,45,.28),0 2px 8px rgba(0,0,0,.08);border:1px solid #e5e7eb;' +
    'font-family:"DM Sans",system-ui,-apple-system,"Segoe UI",sans-serif;transition:transform .28s ease,opacity .28s ease;padding:18px 18px 16px}' +
    '.abc-inst.on{transform:translate(-50%,0);opacity:1}' +
    '.abc-inst-top{display:flex;gap:12px;align-items:flex-start}' +
    '.abc-inst-ico{width:48px;height:48px;border-radius:12px;flex-shrink:0}' +
    '.abc-inst h2{font-size:17px;line-height:1.3;margin:2px 0 4px;font-weight:700;font-family:inherit;color:#1a1a2e}' +
    '.abc-inst p{font-size:14.5px;line-height:1.5;margin:0;color:#374151}' +
    '.abc-inst-x{margin-left:auto;background:none;border:0;font-size:24px;line-height:1;color:#6b7280;cursor:pointer;width:40px;height:40px;margin-top:-8px;margin-right:-8px;border-radius:50%}' +
    '.abc-inst-x:hover{background:#f3f4f6}' +
    '.abc-inst ol{margin:12px 0 0;padding:0;list-style:none;counter-reset:s}' +
    '.abc-inst li{counter-increment:s;display:flex;align-items:center;gap:10px;font-size:15px;line-height:1.4;padding:7px 0;color:#1a1a2e}' +
    '.abc-inst li:before{content:counter(s);width:24px;height:24px;border-radius:50%;background:#007585;color:#fff;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
    '.abc-inst li svg{width:20px;height:20px;vertical-align:-4px;color:#007aff}' +
    '.abc-inst-row{display:flex;gap:10px;margin-top:14px}' +
    '.abc-inst-btn{flex:1;min-height:46px;border-radius:100px;border:0;font:700 15px/1 inherit;font-family:inherit;cursor:pointer}' +
    '.abc-inst-go{background:#007585;color:#fff}.abc-inst-go:hover{background:#005f6b}' +
    '.abc-inst-later{background:#f3f4f6;color:#374151}.abc-inst-later:hover{background:#e5e7eb}' +
    '.abc-inst kbd{font-family:inherit;font-weight:700;background:#f3f4f6;border:1px solid #d1d5db;border-bottom-width:2px;border-radius:6px;padding:1px 7px;font-size:13.5px}' +
    '@media (min-width:768px){.abc-inst{left:auto;right:24px;bottom:24px;transform:translateY(24px)}.abc-inst.on{transform:translateY(0)}}' +
    '@media (prefers-reduced-motion:reduce){.abc-inst{transition:none}}' +
    '@media print{.abc-inst{display:none}}';

  var shareIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  var plusIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';

  var el = null, lastFocus = null;

  function build() {
    var title, body, actions;
    var intro = isMobile
      ? 'Use it on the island, even <strong>without Wi-Fi or data roaming</strong>. Free, no ads, no sign-up.'
      : 'Keep the calculator and guides one click away while you plan your trip. Free, no ads, no sign-up.';
    if (deferred) {
      title = isMobile ? 'Save ABC Tipping to your phone' : 'Install ABC Tipping on this computer';
      body = '<p>' + intro + '</p>';
      actions = '<button class="abc-inst-btn abc-inst-later" data-act="later">Not now</button>' +
                '<button class="abc-inst-btn abc-inst-go" data-act="install">Install app</button>';
    } else if (isIOS) {
      title = 'Save ABC Tipping to your iPhone';
      body = '<p>' + intro + '</p><ol>' +
        '<li><span>Tap the Share button ' + shareIcon + ' in Safari</span></li>' +
        '<li><span>Choose <strong>Add to Home Screen</strong> ' + plusIcon + '</span></li>' +
        '<li><span>Tap <strong>Add</strong>. Done!</span></li></ol>';
      actions = '<button class="abc-inst-btn abc-inst-later" data-act="later">Not now</button>' +
                '<button class="abc-inst-btn abc-inst-go" data-act="done">Got it</button>';
    } else if (isAndroid) {
      title = 'Save ABC Tipping to your phone';
      body = '<p>' + intro + '</p><ol>' +
        '<li><span>Open your browser menu <strong>&#8942;</strong></span></li>' +
        '<li><span>Tap <strong>Add to Home screen</strong> or <strong>Install app</strong></span></li></ol>';
      actions = '<button class="abc-inst-btn abc-inst-later" data-act="later">Not now</button>' +
                '<button class="abc-inst-btn abc-inst-go" data-act="done">Got it</button>';
    } else {
      title = 'Save ABC Tipping for your trip';
      body = '<p>' + intro + '</p><ol><li><span>Press <kbd>' + (isMac ? '&#8984;' : 'Ctrl') + '</kbd> + <kbd>D</kbd> to bookmark this page</span></li>' +
        '<li><span>On your phone, open abctippingguide.com and add it to your home screen</span></li></ol>';
      actions = '<button class="abc-inst-btn abc-inst-later" data-act="later">Not now</button>' +
                '<button class="abc-inst-btn abc-inst-go" data-act="done">Got it</button>';
    }
    if (!document.getElementById('abc-inst-css')) {
      var st = document.createElement('style'); st.id = 'abc-inst-css'; st.textContent = css; document.head.appendChild(st);
    }
    var d = document.createElement('div');
    d.className = 'abc-inst';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'false');
    d.setAttribute('aria-labelledby', 'abc-inst-title');
    d.innerHTML = '<div class="abc-inst-top"><img class="abc-inst-ico" src="/favicon-192.png" alt="" width="48" height="48">' +
      '<div><h2 id="abc-inst-title">' + title + '</h2></div>' +
      '<button class="abc-inst-x" data-act="later" aria-label="Close">&times;</button></div>' +
      body + '<div class="abc-inst-row">' + actions + '</div>';
    d.addEventListener('click', onClick);
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') later(); });
    return d;
  }

  function onClick(e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'later') later();
    else if (act === 'done') { store(KEY_SNOOZE, String(Date.now() + 23 * 864e5)); close(); }
    else if (act === 'install') install();
  }

  function install() {
    if (!deferred) { close(); return; }
    var p = deferred; deferred = null;
    p.prompt();
    if (p.userChoice) p.userChoice.then(function (c) {
      if (c && c.outcome === 'accepted') store(KEY_DONE, '1'); else store(KEY_SNOOZE, String(Date.now()));
    });
    close();
  }

  function later() { store(KEY_SNOOZE, String(Date.now())); close(); }

  function close() {
    if (!el) return;
    var node = el; el = null;
    node.classList.remove('on');
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 300);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  function open(manual) {
    if (el || isStandalone()) return;
    if (!manual && !allowedAuto()) return;
    shownThisVisit = true; session('abc_install_seen', '1');
    lastFocus = document.activeElement;
    el = build();
    document.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (el) el.classList.add('on'); }); });
    if (manual) { var go = el.querySelector('.abc-inst-go'); if (go) go.focus({ preventScroll: true }); }
  }

  // Wait until the cookie bar is out of the way, then show
  function openWhenFree() {
    if (!allowedAuto()) return;
    var cb = document.getElementById('cookieBar');
    if (cb && cb.classList.contains('show')) { setTimeout(openWhenFree, 2500); return; }
    open(false);
  }

  // ---------- Triggers ----------
  function initTriggers() {
    // 1) Calculator: after the first real calculation (bill entered, 3.5s pause)
    var bill = document.getElementById('billAmount');
    if (bill) {
      var t = null;
      bill.addEventListener('input', function () {
        clearTimeout(t);
        if (parseFloat(bill.value) > 0) t = setTimeout(openWhenFree, 3500);
      });
    }
    // 2) Guides: when the reader is halfway through the article
    var article = document.querySelector('.article-body');
    if (article) {
      var onScroll = function () {
        var r = article.getBoundingClientRect();
        var read = (window.innerHeight - r.top) / Math.max(1, r.height);
        if (read > 0.5) { window.removeEventListener('scroll', onScroll); setTimeout(openWhenFree, 800); }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    // 3) The "Add to home screen" button in the offline bar (homepage): works on every device
    var btn = document.getElementById('pwaInstallBtn');
    if (btn && !isStandalone()) {
      btn.style.display = 'inline-flex';
      btn.textContent = '📲 Save to your phone';
      btn.addEventListener('click', function (e) { e.stopImmediatePropagation(); if (deferred) install(); else open(true); }, true);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTriggers); else initTriggers();

  window.abcInstall = { open: function () { open(true); }, close: close };
})();
