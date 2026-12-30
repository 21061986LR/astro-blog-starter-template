// Privacy-first draft: never restore a grant from persistent browser storage.
(() => {
  const id = document.currentScript?.dataset.stream;
  if (!/^G-[A-Z0-9]{6,16}$/.test(id || '') ||
      location.hostname !== 'foreveryoungbeautybylayla.co.uk' ||
      document.querySelector('#fyb-analytics') || window.gtag) return;

  const key = 'fyb-analytics-v1-' + id;
  // A positive choice exists only in this document's memory. Failure to
  // persist a withdrawal must never make a later document start analytics.
  let allowed = false;
  window['ga-disable-' + id] = true;
  const forgetLegacyGrant = () => {
    try { localStorage.removeItem(key); } catch {}
  };
  let channel;
  try { channel = new BroadcastChannel(key); } catch {}
  const cleanupCookies = () => {
    for (const name of ['_ga', '_ga_' + id.slice(2)]) {
      try { document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax'; }
      catch {}
    }
  };
  const panel = document.createElement('details');
  panel.id = 'fyb-analytics';
  panel.style.cssText = 'padding:1rem 1rem 6rem;text-align:center;background:white;color:#142c3a';
  panel.innerHTML = '<summary style="cursor:pointer">Analytics preferences</summary>' +
    '<p>Optional Google Analytics cookies help us measure page visits and clicks to book, call or chat. Google receives this activity. Analytics is off on each new page. You can allow it for this page only, or turn it off again at any time. Other open pages have their own settings. <a style="color:inherit" href="https://policies.google.com/technologies/partner-sites">How Google uses data</a></p>' +
    '<button type="button">Allow analytics for this page</button> <button type="button">Keep analytics off</button><p role="status"></p>';
  document.body.append(panel);
  const [allow, deny] = panel.querySelectorAll('button');
  const status = panel.querySelector('[role=status]');
  let started = false;
  const disable = () => {
    allowed = false;
    window['ga-disable-' + id] = true;
    status.textContent = 'Analytics off';
  };
  const revoke = (notify) => {
    // Disable this document before attempting any fallible cleanup.
    disable();
    forgetLegacyGrant();
    cleanupCookies();
    if (notify) {
      try { channel?.postMessage('off'); } catch {}
    }
  };
  function enable() {
    allowed = true;
    window['ga-disable-' + id] = false;
    status.textContent = 'Analytics allowed for this page';
    if (started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    function tag() { if (allowed && !window['ga-disable-' + id]) window.dataLayer.push(arguments); }
    window.gtag = tag;
    tag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied',
      ad_user_data:'denied', ad_personalization:'denied'});
    tag('js', new Date());
    tag('config', id, {cookie_domain:'none', allow_google_signals:false,
      allow_ad_personalization_signals:false, page_location:location.origin + location.pathname,
      page_referrer:''});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  allow.onclick = () => enable();
  deny.onclick = () => revoke(true);
  if (channel) channel.onmessage = event => {
    if (event.data === 'off') revoke(false);
  };
  // An older open tab may still use the legacy preference.
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      if (!event.newValue || !(Number(event.newValue) > Date.now())) disable();
    }
  });
  // A restored back/forward-cache document must not retain its grant.
  window.addEventListener('pagehide', disable);
  window.addEventListener('pageshow', event => { if (event.persisted) disable(); });
  // Ignore legacy permission on entry; only remove it after explicit withdrawal.
  disable();

  document.addEventListener('click', event => {
    if (!started || window['ga-disable-' + id] || !allowed) return;
    const a = event.target.closest?.('a[href]');
    if (!a) return;
    let url;
    try { url = new URL(a.href); } catch { return; }
    let name;
    if (url.protocol === 'tel:') name = 'phone_call_click';
    else if (url.protocol === 'https:' && ['wa.me','api.whatsapp.com','web.whatsapp.com'].includes(url.hostname))
      name = 'whatsapp_chat_click';
    else if (url.origin === 'https://widget.treatwell.co.uk' &&
      url.pathname === '/place/forever-young-beauty-by-layla/') name = 'treatwell_book_click';
    if (name) window.gtag('event', name, {send_to:id, treatment_page:location.pathname});
  }, true);
})();
