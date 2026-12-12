(function () {
  var script = document.currentScript;
  if (!script) return;
  var code = script.getAttribute('data-code');
  if (!code) return;
  var origin = script.src.replace(/\/widget\.js(\?.*)?$/, '');
  var chatOrigin;
  try { chatOrigin = new URL(origin).origin; } catch (e) { chatOrigin = origin; }
  var color = script.getAttribute('data-color') || '#1890ff';
  var apiOrigin = (script.getAttribute('data-api') || '').replace(/\/$/, '') || 'https://api.yx59262.cyou';
  var logo = script.getAttribute('data-logo') || '';
  if (logo.charAt(0) === '/') logo = apiOrigin + logo;
  var side = script.getAttribute('data-side') === 'left' ? 'left' : 'right';
  var openDelay = parseInt(script.getAttribute('data-open-delay') || '0', 10) || 0;
  var openPcOnly = script.getAttribute('data-open-pc') !== '0';
  var coolHours = parseInt(script.getAttribute('data-cool-hours') || '24', 10) || 24;
  if (openDelay < 0) openDelay = 0;
  if (openDelay > 120) openDelay = 120;
  if (coolHours < 1) coolHours = 1;
  if (coolHours > 168) coolHours = 168;
  var coolKey = 'cs_widget_closed_' + code;
  var hideBtn = script.getAttribute('data-nobtn') === '1';
  var muteSound = script.getAttribute('data-mute-sound') === '1';

  function isH5() {
    var ua = navigator.userAgent || '';
    if (/Android.+Mobile|iPhone|iPod|webOS|BlackBerry|IEMobile/i.test(ua)) return true;
    if (/iPad|Tablet/i.test(ua)) return true;
    if ((navigator.maxTouchPoints || 0) > 1 && /MacIntel/.test(navigator.platform || '')) return true;
    return false;
  }
  var mobile = isH5();

  function userPayload() {
    var u = window.CS_CUSTOMER || window.csCustomer || {};
    return {
      id: u.id || u.member_id || script.getAttribute('data-uid') || '',
      name: u.name || u.nickname || script.getAttribute('data-name') || '',
      avatar: u.avatar || '',
      phone: u.phone || '',
      extra: u.extra || {},
      ts: u.ts || 0,
      sign: u.sign || ''
    };
  }

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', '在线客服');
  if (logo) {
    btn.innerHTML = '<img src="' + logo.replace(/"/g, '') + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">';
  } else {
    btn.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path fill="' + color.replace(/"/g, '') + '" d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-4 3v-3H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></svg>';
  }

  var badge = document.createElement('span');
  badge.setAttribute('style', 'display:none;position:absolute;top:-2px;right:-2px;min-width:18px;height:18px;padding:0 5px;background:#ff4d4f;border:2px solid #fff;border-radius:10px;font-size:11px;font-weight:600;color:#fff;line-height:14px;box-sizing:border-box;text-align:center;');
  btn.appendChild(badge);

  var frameWrap = document.createElement('div');
  var iframe = null;
  var unread = 0;

  function desktopFrame() {
    return 'position:fixed;' + side + ':20px;bottom:88px;z-index:2147483000;width:380px;height:560px;max-width:calc(100vw - 24px);max-height:calc(100vh - 108px);border-radius:16px;overflow:hidden;box-shadow:0 12px 48px rgba(0,0,0,.15),0 2px 8px rgba(0,0,0,.06);background:#fff;';
  }
  function mobileFrame() {
    return 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;width:100%;height:100%;border-radius:0;overflow:hidden;background:#fff;';
  }
  function hexRgb(hex) {
    hex = String(hex || '').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    if (isNaN(n)) return '24,144,255';
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }
  function btnStyle() {
    var size = mobile ? '52px' : '56px';
    return 'position:fixed;' + side + ':20px;bottom:20px;z-index:2147483000;width:' + size + ';height:' + size + ';border-radius:50%;border:0;background:#fff;overflow:hidden;color:#fff;cursor:pointer;box-shadow:0 6px 20px rgba(' + hexRgb(color) + ',.35);display:flex;align-items:center;justify-content:center;padding:0;';
  }

  function pingFrame(type) {
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage({ type: type }, chatOrigin || '*');
    } catch (e) {}
  }
  function pingPage() {
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage({
        type: 'cs:page',
        url: location.href,
        title: document.title || ''
      }, chatOrigin || '*');
    } catch (e) {}
  }
  function setUnread(n) {
    unread = Math.max(0, n | 0);
    if (unread <= 0) {
      badge.style.display = 'none';
      badge.textContent = '';
      return;
    }
    badge.style.display = 'block';
    badge.textContent = unread > 99 ? '99+' : String(unread);
  }

  var audioCtx = null;
  var soundUnlocked = false;
  var lastDingAt = 0;
  function unlockSound() {
    if (muteSound || soundUnlocked) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      soundUnlocked = true;
    } catch (e) {}
  }
  function dingUnread() {
    if (muteSound || opened || !soundUnlocked || !audioCtx) return;
    var now = Date.now();
    if (now - lastDingAt < 1800) return;
    lastDingAt = now;
    try {
      var t0 = audioCtx.currentTime;
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(880, t0);
      o.frequency.exponentialRampToValueAtTime(660, t0 + 0.12);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + 0.2);
    } catch (e) {}
  }

  var opened = false;
  var deskAway = false;
  var ready = false;
  function recentlyClosed() {
    try {
      var t = parseInt(localStorage.getItem(coolKey) || '0', 10);
      if (!t) return false;
      return Date.now() - t < coolHours * 3600 * 1000;
    } catch (e) {
      return false;
    }
  }
  function markClosed() {
    try { localStorage.setItem(coolKey, String(Date.now())); } catch (e) {}
  }
  function applyLayout() {
    var showBtn = !hideBtn && !(opened && mobile);
    btn.setAttribute('style', btnStyle() + (showBtn ? 'display:flex;align-items:center;justify-content:center;' : 'display:none;'));
    if (frameWrap.parentNode) {
      frameWrap.setAttribute('style', (opened ? 'display:block;' : 'display:none;') + (mobile ? mobileFrame() : desktopFrame()));
    }
  }
  function ensureFrame() {
    if (iframe) return;
    iframe = document.createElement('iframe');
    iframe.src = origin + '/c/' + encodeURIComponent(code) + '?channel=widget&device=' + (mobile ? 'h5' : 'pc');
    iframe.setAttribute('style', 'width:100%;height:100%;border:0;background:#fff;');
    iframe.setAttribute('allow', 'clipboard-write');
    iframe.onload = pingPage;
    frameWrap.appendChild(iframe);
    document.body.appendChild(frameWrap);
  }
  function show() {
    opened = true;
    ensureFrame();
    setUnread(0);
    applyLayout();
    pingFrame('cs:visible');
    pingPage();
  }
  function hide() {
    opened = false;
    applyLayout();
    pingFrame('cs:hidden');
    markClosed();
  }

  window.addEventListener('message', function (e) {
    if (!e.data) return;
    if (chatOrigin && e.origin !== chatOrigin) return;
    if (e.data.type === 'cs:need-user') {
      e.source.postMessage({ type: 'cs:user', user: userPayload() }, e.origin);
    }
    if (e.data.type === 'cs:ready') {
      ready = true;
      deskAway = !!e.data.away;
      pingPage();
    }
    if (e.data.type === 'cs:close') {
      hide();
    }
    if (e.data.type === 'cs:unread') {
      if (!opened) {
        setUnread(unread + (Number(e.data.n) || 1));
        dingUnread();
      }
    }
    if (e.data.type === 'cs:down') {
      opened = false;
      if (btn.parentNode) btn.parentNode.removeChild(btn);
      if (frameWrap.parentNode) frameWrap.parentNode.removeChild(frameWrap);
    }
  });

  btn.onclick = function () {
    unlockSound();
    if (opened) hide();
    else show();
  };
  document.addEventListener('pointerdown', unlockSound, { once: true, passive: true });
  document.addEventListener('keydown', unlockSound, { once: true });
  applyLayout();
  document.body.appendChild(btn);
  window.CSKefu = {
    open: show,
    close: hide,
    hideBtn: function () {
      hideBtn = true;
      applyLayout();
    },
    showBtn: function () {
      hideBtn = false;
      applyLayout();
    }
  };

  function maybeAutoOpen() {
    if (!openDelay) return;
    if (openPcOnly && mobile) return;
    if (recentlyClosed()) return;
    var start = Date.now();
    fetch(apiOrigin + '/api/open/bootstrap?code=' + encodeURIComponent(code), { credentials: 'omit' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        ready = true;
        deskAway = !!(j && j.data && j.data.away);
      })
      .catch(function () { ready = true; deskAway = true; });
    var wait = setInterval(function () {
      if (opened || recentlyClosed()) {
        clearInterval(wait);
        return;
      }
      var waited = Date.now() - start;
      if (waited < openDelay * 1000) return;
      if (!ready && waited < openDelay * 1000 + 4000) return;
      clearInterval(wait);
      if (opened || recentlyClosed()) return;
      if (deskAway) return;
      show();
    }, 200);
  }
  maybeAutoOpen();
  setInterval(pingPage, 8000);
  window.addEventListener('hashchange', pingPage);
  window.addEventListener('popstate', pingPage);
})();
