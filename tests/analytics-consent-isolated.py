# Run from repository root with Python Playwright and Chromium already installed.
# CHROMIUM_PATH is optional; otherwise uses Playwright's installed Chromium.
# All requests intercepted; dummy analytics stream; no live GA4 traffic.
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, subprocess
URL='https://foreveryoungbeautybylayla.co.uk/'
ID='G-TEST123456'
KEY='fyb-analytics-v1-'+ID
HTML='''<!doctype html><body><a href="https://widget.treatwell.co.uk/place/forever-young-beauty-by-layla/">Book</a><a href="https://wa.me/441234567890">Chat</a><script src="/booking-tracking.js" data-stream="G-TEST123456"></script></body>'''
INJECT="""({key,mode})=>{
 if(location.origin!=='https://foreveryoungbeautybylayla.co.uk')return;
 // Seed stale legacy permission in each test document before injecting failures.
 try { if(!sessionStorage.getItem('seed')) {localStorage.setItem(key,''+(Date.now()+86400000));sessionStorage.setItem('seed','1');} } catch{}
 if(mode.includes('throw-remove')) Storage.prototype.removeItem=function(){throw new Error('remove failure')};
 if(mode.includes('silent-remove')) Storage.prototype.removeItem=function(){};
 if(mode.includes('deny-read')) Storage.prototype.getItem=function(){throw new Error('read failure')};
 if(mode.includes('deny-write')) Storage.prototype.setItem=function(){throw new Error('write failure')};
 if(mode.includes('cookie-throw')) Object.defineProperty(document,'cookie',{get(){throw new Error('cookie access')},set(){throw new Error('cookie write')}});
 if(mode.includes('channel-denied')) window.BroadcastChannel=function(){throw new Error('unavailable')};
 document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()});
}"""
SNAP="""()=>({off:window['ga-disable-G-TEST123456']===true,events:(window.dataLayer||[]).filter(x=>x[0]==='event').map(x=>x[1]),loads:window.stubLoads||0,status:document.querySelector('#fyb-analytics [role=status]')?.textContent})"""
res=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND'],headless=True)
 modes=['normal','throw-remove','silent-remove','throw-remove cookie-throw','silent-remove cookie-throw','throw-remove deny-write cookie-throw','deny-read throw-remove deny-write cookie-throw','throw-remove cookie-throw channel-denied']
 for name in ['baseline','candidate']:
  source=(subprocess.check_output(['git','show','3b2607b3c6f92404d993d7defeb0b2aa98261f0e:public/booking-tracking.js'],text=True) if name=='baseline' else Path('public/booking-tracking.js').read_text())
  for mode in modes:
   c=b.new_context(service_workers='block')
   def route(r):
    u=r.request.url
    if u.startswith(URL) and u.split('?')[0].endswith('/booking-tracking.js'):r.fulfill(status=200,content_type='application/javascript',body=source)
    elif u.startswith(URL):r.fulfill(status=200,content_type='text/html',body=HTML)
    elif u.startswith('https://www.googletagmanager.com/gtag/js?'):r.fulfill(status=200,content_type='application/javascript',body='window.stubLoads=(window.stubLoads||0)+1;')
    else:r.abort()
   c.route('**/*',route)
   c.add_init_script(script='('+INJECT+')('+json.dumps({'key':KEY,'mode':mode})+')')
   p=c.new_page();p.goto(URL);p.wait_for_load_state('networkidle');p.locator('summary').click();pre=p.evaluate(SNAP);p.locator('a').first.click();preclick=p.evaluate(SNAP)
   p.locator('#fyb-analytics button').first.click();p.wait_for_load_state('networkidle');p.locator('a').first.click();p.locator('a').nth(1).click();grant=p.evaluate(SNAP)
   p.locator('#fyb-analytics button').nth(1).click();p.locator('a').first.click();deny=p.evaluate(SNAP)
   # Immediate new document; same origin and profile, no waiting for cleanup.
   p.reload();p.wait_for_load_state('networkidle');fresh=p.evaluate(SNAP);p.locator('a').first.click();freshclick=p.evaluate(SNAP)
   res.append({'variant':name,'mode':mode,'pre':pre,'preclick':preclick,'grant':grant,'deny':deny,'fresh':fresh,'freshclick':freshclick})
   c.close()
 # Separate tabs and browser lifecycle tests using candidate.
 source=Path('public/booking-tracking.js').read_text()
 for mode in ['normal','throw-remove cookie-throw','throw-remove cookie-throw channel-denied']:
  c=b.new_context(service_workers='block');c.route('**/*',route);c.add_init_script(script='('+INJECT+')('+json.dumps({'key':KEY,'mode':mode})+')')
  a=c.new_page();a.goto(URL);d=c.new_page();d.goto(URL)
  for p in [a,d]:p.locator('summary').click();p.locator('#fyb-analytics button').first.click();p.wait_for_load_state('networkidle')
  a.locator('#fyb-analytics button').nth(1).click()
  d.wait_for_timeout(100)
  d.locator('a').first.click()
  sibling=d.evaluate(SNAP)
  # Verify restored document is explicitly deactivated after pagehide/pageshow.
  d.evaluate("()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));}")
  restored=d.evaluate(SNAP)
  res.append({'variant':'candidate-cross-tab','mode':mode,'sibling':sibling,'restored':restored})
  c.close()
 b.close()

for x in res:
 if x['variant']=='candidate-cross-tab': print(x['variant'],x['mode'],'sibling off',x['sibling']['off'],'restored off',x['restored']['off'])
 else: print(x['variant'],x['mode'],'startup',x['pre']['loads'],'allowed events',len(x['grant']['events']),'denial added',len(x['deny']['events'])-len(x['grant']['events']),'restart',x['fresh']['loads'],'fresh events',len(x['freshclick']['events']))

# Assertions for the scoped privacy guarantee. Cross-tab delivery remains
# best effort; the channel-denied row deliberately exposes its limitation.
for x in res:
 if x['variant']=='candidate':
  assert x['pre']['loads']==0 and not x['preclick']['events'], x
  assert x['grant']['events']==['treatwell_book_click','whatsapp_chat_click'], x
  assert x['deny']['off'] and x['deny']['events']==x['grant']['events'], x
  assert x['fresh']['off'] and x['fresh']['loads']==0 and not x['freshclick']['events'], x
 elif x['variant']=='candidate-cross-tab':
  assert x['restored']['off'], x
  if 'channel-denied' not in x['mode']: assert x['sibling']['off'], x

# Immediate close and reopen, without retry or delayed cleanup.
results=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND'],headless=True)
 for name in ['baseline','candidate']:
  source=(subprocess.check_output(['git','show','3b2607b3c6f92404d993d7defeb0b2aa98261f0e:public/booking-tracking.js'],text=True) if name=='baseline' else Path('public/booking-tracking.js').read_text())
  for mode in ['normal','throw-remove cookie-throw','silent-remove cookie-throw','throw-remove deny-write cookie-throw']:
   c=b.new_context(service_workers='block')
   def route(r):
    u=r.request.url
    if u.startswith(URL) and u.split('?')[0].endswith('/booking-tracking.js'):r.fulfill(status=200,content_type='application/javascript',body=source)
    elif u.startswith(URL):r.fulfill(status=200,content_type='text/html',body=HTML)
    elif u.startswith('https://www.googletagmanager.com/gtag/js?'):r.fulfill(status=200,content_type='application/javascript',body='window.stubLoads=(window.stubLoads||0)+1;')
    else:r.abort()
   c.route('**/*',route)
   # Seed only once per browser profile by pre-creating the grant in the first document.
   inj=INJECT.replace("if(!sessionStorage.getItem('seed'))", "if(!localStorage.getItem('test-seeded'))").replace("sessionStorage.setItem('seed','1')", "localStorage.setItem('test-seeded','1')")
   c.add_init_script(script='('+inj+')('+json.dumps({'key':KEY,'mode':mode})+')')
   p=c.new_page();p.goto(URL);p.locator('summary').click();p.locator('#fyb-analytics button').first.click();p.wait_for_load_state('networkidle')
   p.locator('#fyb-analytics button').nth(1).click();p.close()
   n=c.new_page();n.goto(URL);n.wait_for_load_state('networkidle');fresh=n.evaluate(SNAP)
   results.append(dict(variant=name,mode=mode,**fresh));c.close()
 b.close()

for x in results:print(x['variant'],x['mode'],'restart',x['loads'], 'off',x['off'])

for x in results:
 if x['variant']=='candidate': assert x['off'] and x['loads']==0, x
