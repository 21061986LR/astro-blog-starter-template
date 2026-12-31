"""Reproducible local regression. Intercept every request, dummy stream, no external network."""
from pathlib import Path
import sys, os, json, subprocess
from playwright.sync_api import sync_playwright
URL='https://foreveryoungbeautybylayla.co.uk/'
ID='G-TEST123456'; KEY='fyb-analytics-v1-'+ID
HTML='<!doctype html><body><a id="book" href="https://widget.treatwell.co.uk/place/forever-young-beauty-by-layla/">Book</a><a id="chat" href="https://wa.me/441234567890">Chat</a><script src="/booking-tracking.js" data-stream="'+ID+'"></script></body>'
INJECT="""({mode,key})=>{
 if(location.origin!=='https://foreveryoungbeautybylayla.co.uk')return;
 if(location.pathname==='/recovered/')mode='';
 const rm=Storage.prototype.removeItem, wr=Storage.prototype.setItem, rd=Storage.prototype.getItem;
 if(mode.includes('remove-throw'))Storage.prototype.removeItem=function(k){if(k===key)throw Error('remove denied');return rm.call(this,k)};
 if(mode.includes('remove-silent'))Storage.prototype.removeItem=function(k){if(k===key)return;return rm.call(this,k)};
 if(mode.includes('write-throw'))Storage.prototype.setItem=function(k,v){if(k===key)throw Error('write denied');return wr.call(this,k,v)};
 if(mode.includes('read-throw'))Storage.prototype.getItem=function(k){if(k===key)throw Error('read denied');return rd.call(this,k)};
 const desc=Object.getOwnPropertyDescriptor(Document.prototype,'cookie')||Object.getOwnPropertyDescriptor(HTMLDocument.prototype,'cookie');
 if(mode.includes('cookie-read')||mode.includes('cookie-all')||mode.includes('cookie-write'))Object.defineProperty(document,'cookie',{get(){if(mode.includes('cookie-read')||mode.includes('cookie-all'))throw Error('cookie read denied');return desc.get.call(document)},set(v){if(mode.includes('cookie-write')||mode.includes('cookie-all'))throw Error('cookie write denied');desc.set.call(document,v)}});
 if(mode.includes('no-channel'))window.BroadcastChannel=function(){throw Error('channel unavailable')};
 document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()});
}"""
SNAP="""()=>({off:window['ga-disable-G-TEST123456']===true,loads:window.stubLoads||0,events:(window.dataLayer||[]).filter(x=>x[0]==='event').map(x=>x[1]),config:(window.dataLayer||[]).filter(x=>x[0]==='config').map(x=>x[2]),status:document.querySelector('#fyb-analytics [role=status]')?.textContent})"""
# Use storage_state so seeding happens before failures, only once per context, not on reload.
def state(grant=None,off=False,ga=False):
 from time import time
 cookies=[]
 def cookie(n,v): return {'name':n,'value':v,'domain':'foreveryoungbeautybylayla.co.uk','path':'/','expires':-1,'httpOnly':False,'secure':True,'sameSite':'Lax'}
 if off:cookies.append(cookie('fyb_analytics_off','1'))
 if ga:cookies.extend([cookie('_ga','GA1.1.123.456'),cookie('_ga_TEST123456','GS2.1.123')])
 return {'cookies':cookies,'origins':[{'origin':URL.rstrip('/'),'localStorage':[] if grant is None else [{'name':KEY,'value':str(int(time()*1000)+grant)}]}]}
def open_ctx(b,source,mode='',grant=None,off=False,ga=False):
 c=b.new_context(service_workers='block',storage_state=state(grant,off,ga))
 def route(r):
  u=r.request.url
  if u.startswith(URL) and u.split('?')[0].endswith('/booking-tracking.js'):r.fulfill(status=200,content_type='application/javascript',body=source)
  elif u.startswith(URL):r.fulfill(status=200,content_type='text/html',body=HTML)
  elif u.startswith('https://www.googletagmanager.com/gtag/js?'):r.fulfill(status=200,content_type='application/javascript',body='window.stubLoads=(window.stubLoads||0)+1;')
  else:r.abort()
 c.route('**/*',route)
 c.add_init_script(script='('+INJECT+')('+json.dumps({'key':KEY,'mode':mode})+')')
 return c
def page(c,path=''):
 p=c.new_page();p.goto(URL+path);p.wait_for_load_state('networkidle');return p
def open_panel(p):
 if p.locator('#fyb-analytics').get_attribute('open') is None:p.locator('summary').click()
def allow(p):
 open_panel(p);p.locator('#fyb-analytics button').first.click();p.wait_for_load_state('networkidle')
def deny(p):
 open_panel(p);p.locator('#fyb-analytics button').nth(1).click()
def snap(p):return p.evaluate(SNAP)
def cookies(c):return [x['name'] for x in c.cookies()]
def fixture_sources():
 if len(sys.argv)>1:
  return {Path(p).stem:Path(p).read_text() for p in sys.argv[1:]}
 return {'baseline':subprocess.check_output(['git','show','3b2607b3c6f92404d993d7defeb0b2aa98261f0e:public/booking-tracking.js'],text=True),'candidate':Path('public/booking-tracking.js').read_text()}
results=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND'])
 for name,source in fixture_sources().items():
  def add(case,**x):
   row=dict(variant=name,case=case,**x);results.append(row);print(json.dumps(row),flush=True)
  # Fresh visitor, grant once, then visit 3 subsequent pages.
  c=open_ctx(b,source);p=page(c);pre=snap(p);allow(p);p.wait_for_function('window.stubLoads === 1',timeout=3000);first=snap(p);pages=[first];clicks=[]
  for i in range(1,4):
   p.goto(URL+'journey-'+str(i)+'/');p.wait_for_load_state('networkidle');p.locator('#book').click();pages.append(snap(p));clicks.append(snap(p)['events'].count('treatwell_book_click'))
  add('four-page',before=pre,tag_loads=sum(x['loads'] for x in pages),later_clicks=sum(clicks),config=first['config']);c.close()
  # Seed actual cookies without consent or with expired grant.
  for mode,grant,off in [('absent',None,False),('expired',-1000,False),('withdrawn',86400000,True)]:
   c=open_ctx(b,source,grant=grant,off=off,ga=True);p=page(c);add('cookies-'+mode,remaining=cookies(c),snapshot=snap(p));c.close()
  # Eight matched withdrawal failure cases with stale valid legacy permission.
  for mode in ['', 'remove-throw','remove-silent','remove-throw cookie-all','remove-silent cookie-write','remove-throw write-throw','remove-throw write-throw cookie-write','remove-throw write-throw cookie-all']:
   c=open_ctx(b,source,mode,grant=86400000,ga=True);p=page(c);before=snap(p);deny(p);p.locator('#book').click();after=snap(p);p.close();n=page(c,'next/');n.locator('#book').click();fresh=snap(n);n.goto(URL+'recovered/');n.wait_for_load_state('networkidle');add('withdraw',mode=mode or 'normal',before=before,after=after,fresh=fresh,recovered=snap(n),remaining=cookies(c));c.close()
  # Independently consented tabs (seed legacy grant plus click allow to include PR42).
  for mode in ['', 'no-channel','remove-throw write-throw no-channel','remove-throw write-throw cookie-write','remove-throw write-throw cookie-write no-channel']:
   c=open_ctx(b,source,mode,grant=86400000);a=page(c);d=page(c)
   # only PR42 needs fresh opt-in, avoid modifying stale legacy seeded for others
   for p in [a,d]:
    if not snap(p)['loads']:allow(p)
   deny(a);d.wait_for_timeout(150);early=snap(d);d.wait_for_timeout(1100);settled=snap(d);d.locator('#book').click();r=snap(d)
   add('tabs',mode=mode or 'normal',sibling=r,early=early,settled=settled,withdrawing=snap(a));c.close()
  # Fallback marker already exists but read fails: must not resurrect prior consent.
  c=open_ctx(b,source,'cookie-read',grant=86400000,off=True,ga=True);p=page(c);p.locator('#book').click();add('unreadable-off-marker',snapshot=snap(p));c.close()
  # Re-opt-in after a saved denial must not occur if fresh opt-in write cannot be verified.
  c=open_ctx(b,source,'write-throw',grant=86400000,off=True);p=page(c);allow(p);p.locator('#book').click();add('regrant-write-failure',snapshot=snap(p),remaining=cookies(c));c.close()
 b.close()
Path(os.environ.get('CONSENT_RESULTS','consent-results.json')).write_text(json.dumps(results,indent=2))

# Run from repo root with Playwright and Chromium. Optional file arguments
# allow historical comparisons. Only enforce invariants on the current draft.
for x in results:
 if x['variant'] not in ('candidate','hardened'): continue
 case=x['case']
 if case=='four-page':
  assert not x['before']['loads'] and x['tag_loads']==4 and x['later_clicks']==3,x
  assert x['config'][0]['cookie_expires']==15552000 and x['config'][0]['cookie_update'] is False,x
 elif case.startswith('cookies-'):
  assert not any(k.startswith('_ga') for k in x['remaining']) and not x['snapshot']['loads'],x
 elif case=='withdraw':
  assert x['after']['off'] and not x['after']['events'],x
  if 'write-throw cookie-' in x['mode']:
   assert 'would not save' in x['after']['status'],x
   if x['recovered']['loads']: print('KNOWN LIMIT: no durable write',x['mode'])
  else:
   assert not x['fresh']['loads'] and not x['recovered']['loads'],x
 elif case=='tabs':
  if x['mode']=='remove-throw write-throw cookie-write no-channel':
   if x['sibling']['events']: print('KNOWN LIMIT: no storage or channel')
  else:
   assert x['settled']['off'] and not x['sibling']['events'],x
 else:
  assert x['snapshot']['off'] and not x['snapshot']['loads'],x
  if case=='regrant-write-failure': assert 'fyb_analytics_off' in x['remaining'],x
