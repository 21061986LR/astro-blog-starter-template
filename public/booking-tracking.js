// Only load the site's own GA4 stream after an explicit opt-in.
(() => {
  const id = document.currentScript?.dataset.stream;
  if (!/^G-[A-Z0-9]{6,16}$/.test(id || '') ||
      location.hostname !== 'foreveryoungbeautybylayla.co.uk' ||
      document.querySelector('#fyb-analytics') || window.gtag) return;

  const key = 'fyb-analytics-v1-' + id;
  const offCookie = 'fyb_analytics_off';
  const offNoted = () => {
    try { return document.cookie.split('; ').includes(offCookie + '=1'); } catch { return false; }
  };
  const granted = () => {
    try { return Number(localStorage.getItem(key)) > Date.now(); } catch { return false; }
  };
  // Withdrawal recorded in either place always wins over a remembered grant.
  const preference = () => granted() && !offNoted();
  const setCookie = value => { try { document.cookie = value + '; Path=/; Secure; SameSite=Lax'; } catch {} };
  let channel;
  try { channel = new BroadcastChannel(key); } catch {}
  const panel = document.createElement('details');
  panel.id = 'fyb-analytics';
  panel.style.cssText = 'padding:1rem 1rem 6rem;text-align:center;background:white;color:#142c3a';
  panel.innerHTML = '<summary style="cursor:pointer">Analytics preferences</summary>' +
    '<p>Optional Google Analytics cookies help us measure page visits and clicks to book, call or chat. Google receives this activity. Your choice lasts up to six months. You can change it here at any time. <a style="color:inherit" href="https://policies.google.com/technologies/partner-sites">How Google uses data</a></p>' +
    '<button type="button">Allow analytics</button> <button type="button">Keep analytics off</button><p role="status"></p>';
  document.body.append(panel);
  const [allow, deny] = panel.querySelectorAll('button');
  const status = panel.querySelector('[role=status]');
  let started = false;
  const disable = () => {
    window['ga-disable-' + id] = true;
    status.textContent = 'Analytics off';
    for (const name of ['_ga', '_ga_' + id.slice(2)]) setCookie(name + '=; Max-Age=0');
  };
  // Returns true only when the withdrawal is confirmed for future pages.
  const forget = () => {
    try { localStorage.removeItem(key); } catch {}
    if (granted()) { try { localStorage.setItem(key, '0'); } catch {} }
    let gone = false;
    try { gone = !(Number(localStorage.getItem(key)) > Date.now()); } catch {}
    if (gone) return true;
    setCookie(offCookie + '=1; Max-Age=15552000');
    return offNoted();
  };
  function enable() {
    window['ga-disable-' + id] = false;
    status.textContent = 'Analytics allowed';
    if (started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    function tag() { window.dataLayer.push(arguments); }
    window.gtag = tag;
    tag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied',
      ad_user_data:'denied', ad_personalization:'denied'});
    tag('js', new Date());
    tag('config', id, {cookie_domain:'none', cookie_expires:15552000, allow_google_signals:false,
      allow_ad_personalization_signals:false, page_location:location.origin + location.pathname,
      page_referrer:''});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  allow.onclick = () => {
    setCookie(offCookie + '=; Max-Age=0');
    try { localStorage.setItem(key, String(Date.now() + 180 * 86400000)); } catch {}
    if (preference()) enable();
    else status.textContent = 'Could not save your choice. Analytics remains off.';
  };
  deny.onclick = () => {
    disable();
    const saved = forget();
    try { channel?.postMessage('off'); } catch {}
    if (!saved) status.textContent = 'Analytics is off on this page, but your browser would not save that. Clear this site\u2019s data to keep it off.';
  };
  if (channel) channel.onmessage = event => { if (event.data === 'off') disable(); };
  window.addEventListener('storage', () => { if (!preference()) disable(); });
  if (preference()) enable();
  else disable();

  document.addEventListener('click', event => {
    if (!started || window['ga-disable-' + id] || !preference()) return;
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
