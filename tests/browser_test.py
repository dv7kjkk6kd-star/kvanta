import asyncio,sys
import os; os.makedirs('shots',exist_ok=True)
from playwright.async_api import async_playwright
MOCK=open(__import__('os').path.join(__import__('os').path.dirname(__file__),'mock-alpha-vantage.js')).read()
async def run(b,w,h,tag,mock):
    pg=await b.new_page(viewport={'width':w,'height':h});errs=[]
    pg.on('pageerror',lambda e:errs.append('PE '+str(e)));pg.on('console',lambda m:errs.append('CE '+m.text) if m.type=='error' else None)
    if mock: await pg.add_init_script(MOCK)
    await pg.goto('file://'+__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','terminal','index.html'))+'');await pg.wait_for_timeout(1200)
    async def shot(n,full=False):
        await pg.screenshot(path=f'shots/v_{tag}_{n}.png',full_page=full)
        sw=await pg.evaluate('document.documentElement.scrollWidth')
        if sw>w: errs.append(f'{n} overflow {sw}')
    if mock:
        await pg.click('#loadOne');await pg.wait_for_timeout(500)
    await shot('trhy',tag=='m')
    await pg.evaluate("location.hash='#robot'");await pg.wait_for_timeout(800)
    if tag=='d':
        await pg.click('#rCmp');await pg.wait_for_timeout(500);await pg.click('#rOpt');await pg.wait_for_timeout(400)
        await pg.select_option('#rStrat','super');await pg.wait_for_timeout(300)
    await shot('robot',True)
    await pg.evaluate("location.hash='#kopie'");await pg.wait_for_timeout(500)
    if mock:
        await pg.click('#kTab [data-k=\"0\"]');await pg.wait_for_timeout(300)
        await pg.click('#fGo');await pg.click('#fGo');await pg.wait_for_timeout(800)
    await shot('kopie',True)
    await pg.evaluate("location.hash='#makro'");await pg.wait_for_timeout(500)
    if mock: await pg.click('#macLoad');await pg.wait_for_timeout(500)
    await shot('makro',True)
    await pg.evaluate("location.hash='#agenti'");await pg.wait_for_timeout(500)
    if mock:
        await pg.click('#aFund');await pg.wait_for_timeout(300);await pg.click('#aNews');await pg.wait_for_timeout(300);await pg.click('#aRun');await pg.wait_for_timeout(1500)
    await shot('agenti',True)
    await pg.evaluate("location.hash='#riziko'");await pg.wait_for_timeout(500);await shot('riziko')
    await pg.evaluate("location.hash='#dcf'");await pg.wait_for_timeout(500);await shot('dcf')
    if mock: print('calls',await pg.evaluate('window.__calls.map(c=>c[0]).join(",")'))
    print(tag,mock,errs);await pg.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--no-sandbox'])
        await run(b,1440,1000,'d',True);await run(b,390,844,'m',False);await run(b,1440,1000,'s',False)
        await b.close()
asyncio.run(main())
