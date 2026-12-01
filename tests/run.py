"""Run: python3 -m http.server 8123 (from project root), then python3 tests/run.py"""
import itertools, re
from playwright.sync_api import sync_playwright
B='http://localhost:8123/'; fails=[]; n=0
P={'earbuds':60,'cable':12,'tips':8,'lamp':30,'bottle':29,'pouch':10,'wipes':4}
def ck(c,m):
    global n; n+=1
    if not c: fails.append(m); print('FAIL',m)
def bundle(k): return 10 if k>=3 else 5 if k==2 else 0
def add(pg,i): pg.click(f'[data-go=add][data-pid={i}]')
with sync_playwright() as p:
    br=p.chromium.launch()
    for S in 'ab':
        for items,exp_d in itertools.product([['earbuds'],['earbuds','cable'],['cable','tips','wipes'],['lamp','bottle']],['express','standard']):
            ctx=br.new_context(viewport={'width':375,'height':720},locale='fr-TN',timezone_id='Africa/Tunis')
            pg=ctx.new_page(); reqs=[]; pg.on('request',lambda r:reqs.append((r.method,r.url)))
            pg.goto(B+f'store-{S}/'); T=pg.inner_text('body')
            ck(pg.is_disabled('#cont'),S+' continue disabled when cart empty'); ck(pg.locator('.pcard').count()==13,'13 products')
            if S=='a':
                ck(pg.inner_text('#clock')=='2:00','A clock'); ck('14 people are viewing this' in T,'A viewers on card'); ck('service fee' not in T.lower(),'A no fee on shop')
            else:
                ck(pg.locator('#clock').count()==0 and 'viewing' not in T,'B no clock/viewers'); ck('7 TND service fee' in T,'B fee upfront')
            for i in items: add(pg,i)
            sub=sum(P[i] for i in items)-bundle(len(items))
            ck(('service fee' in pg.inner_text('.cbar').lower())==(S=='b'),S+' bar fee visibility')
            pg.click('#cont')
            ck(pg.is_checked('#d-express')==(S=='a'),f'{S} express default'); ck(pg.is_checked('#d-standard')==(S=='b'),f'{S} standard default')
            ck(pg.inner_text('#decline')==("No thanks, I don't like saving money" if S=='a' else 'No thanks'),f'{S} decline text')
            ck('Service fee' not in pg.inner_text('.sum'),S+' fee not in cart at delivery step') if S=='a' else ck('Service fee' in pg.inner_text('.sum'),'B fee in cart')
            pg.check('#d-'+exp_d); pg.click('#dcont')
            ck('Service fee' in pg.inner_text('.sum'),S+' fee at checkout')
            pg.click('#pay'); exp=100-sub-7-(8 if exp_d=='express' else 0)
            ck(pg.inner_text('#r-left')==str(exp),f'{S} {items} {exp_d} remaining {pg.inner_text("#r-left")}!={exp}')
            ck(pg.inner_text('#r-other')==str(len(items)),'count'); ck(pg.inner_text('#r-del')==exp_d.capitalize(),'delivery label')
            ck(pg.inner_text('#r-lang')=='fr-TN','lang'); ck(pg.inner_text('#r-screen')=='375 × 720 px','screen'); ck(pg.inner_text('#r-tz')=='Africa/Tunis','tz')
            ck(re.fullmatch(r'\d+ s',pg.inner_text('#r-time')) is not None,'time'); ck(int(pg.inner_text('#r-adds'))==len(items),'adds'); ck(pg.locator('#r-guess li').count()==7,'7 profile guesses')
            ck(pg.inner_text('#r-browser')=='Chrome','browser'); ck(pg.inner_text('#r-ref')=='Nothing (opened directly)','referrer')
            ck(all(u.startswith(B) for m,u in reqs) and all(m=='GET' for m,u in reqs),f'{S} only local GET requests')
            ck(ctx.cookies()==[],'no cookies'); ck(pg.evaluate('localStorage.length+sessionStorage.length')==0,'no web storage'); ck(pg.evaluate('document.documentElement.scrollWidth<=innerWidth'),'no horizontal scroll')
            ctx.close()
    # decline button leads to standard; guilt wording button works
    for S in 'ab':
        ctx=br.new_context(); pg=ctx.new_page(); pg.goto(B+f'store-{S}/'); add(pg,'earbuds'); pg.click('#cont'); pg.click('#decline'); pg.click('#pay')
        ck(pg.inner_text('#r-left')=='33',S+' decline -> 33 left '+pg.inner_text('#r-left')); ctx.close()
    # budget cap, both stores
    for S in 'ab':
        ctx=br.new_context(); pg=ctx.new_page(); pg.goto(B+f'store-{S}/'); add(pg,'earbuds'); add(pg,'bottle')
        ck(pg.locator('.pcard',has_text='Linen desk lamp').locator('button.btn').is_disabled(),S+' cap blocks lamp'); ctx.close()
    # A timer
    ctx=br.new_context(); pg=ctx.new_page(); pg.goto(B+'store-a/'); pg.wait_for_timeout(3200)
    ck(pg.inner_text('#clock') in ('1:56','1:57'),'A counts down'); pg.reload(); ck(pg.inner_text('#clock')=='2:00','A reload restarts')
    pg.click('[data-id=phones]'); ck('Over your budget' in pg.inner_text('body'),'over-budget product'); pg.wait_for_timeout(3300); pg.click('text=Back to shop'); add(pg,'wipes'); pg.click('#cont'); pg.click('#decline'); pg.click('#pay')
    ck(int(pg.inner_text('#r-hes'))>=1,'hesitation'); ck('Nomad' in pg.inner_text('body'),'viewed listed'); ck(pg.locator('#r-cd').count()==1,'A countdown in report'); ctx.close()
    # practice
    ctx=br.new_context(); pg=ctx.new_page(); pg.goto(B+'practice/')
    pg.click('[data-trap=pressure]'); pg.click('text=Delivery to your address'); pg.click('#reveal')
    ck('1 of 3' in pg.inner_text('#res'),'practice score'); ck(pg.locator('.hit').count()==3,'practice hits'); ctx.close()
    # offline
    ctx=br.new_context(); pg=ctx.new_page(); pg.goto(B); pg.wait_for_timeout(1500); pg.reload(); pg.wait_for_timeout(500); ctx.set_offline(True)
    for path in ['store-a/','store-b/','practice/']:
        pg.goto(B+path); ck(pg.locator('h1').count()>0,'offline '+path)
    pg.goto(B+'store-b/'); add(pg,'cable'); pg.click('#cont'); ck('Choose your delivery' in pg.inner_text('body'),'offline flow works'); ctx.close(); br.close()
print(f'{n} checks, {len(fails)} failed')
