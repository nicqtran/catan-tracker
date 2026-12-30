const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('fs');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'..','index.html')).href;
(async()=>{
const browser=await chromium.launch();
try{
const errors=[];
const page=await browser.newPage({viewport:{width:1280,height:970},reducedMotion:'reduce'});
page.setDefaultTimeout(3500);
page.on('pageerror',e=>{errors.push(e.message);console.error(e)});

const click=sel=>page.locator(sel).click(),key=value=>page.keyboard.press(value),get=sel=>page.locator(sel).innerText(),r=()=>page.evaluate(()=>rolls());
await page.goto(url);
assert.equal(await page.getAttribute('#barMode','aria-pressed'),'true');
assert.equal(await page.getAttribute('#curveMode','aria-pressed'),'false');
assert.ok(await page.isVisible('#expectedArea path'));
assert.ok(!await page.isVisible('#curve'));
assert.equal(await page.locator('#plot .expected').count(),0);
assert.equal(await page.locator('#expectedArea path').evaluate(p=>getComputedStyle(p).stroke),'none');
await page.keyboard.type('234567890-=');
assert.deepEqual(await r(),[2,3,4,5,6,7,8,9,10,11,12]);
assert.equal(await page.locator('#bars i:visible').count(),11);
await page.keyboard.type('101112');
await key('Backspace');await key('Backquote');
assert.deepEqual(await r(),[2,3,4,5,6,7,8,9,10,11,12,10]);
await click('#undo');assert.equal(await get('#gap'),'2 · 10 rolls');
await click('#historyButton');
for(const width of [530,1280]){
 await page.setViewportSize({width,height:970});
 const centered=await page.locator('.log .chip').evaluateAll(chips=>chips.length===11&&chips.every(chip=>{
  const circle=chip.getBoundingClientRect(),range=document.createRange();
  range.selectNodeContents(chip);
  const text=range.getBoundingClientRect();
  return Math.abs(text.left+text.width/2-circle.left-circle.width/2)<1&&
   Math.abs(text.top+text.height/2-circle.top-circle.height/2)<2;
 }));
 assert.ok(centered,'Roll totals must be centred inside the history circles at '+width+' px');
}
await click('.close');
await click('#newGame');await click('#start');
assert.deepEqual(await r(),[]);
async function add(name,nums,city=false,material){
 await click('#addPlayer');await page.fill('#playerName',name);await key('Enter');
 if(city)await click('#types button:last-child');
 await page.keyboard.type(nums);
 if(material)await click('#materials [data-r="'+material+'"]');
 await click('#commit');
}
await add('Maya','6810',false,'1');
await add('Sam','6412',true,'1');
assert.deepEqual(await r(),[]);
await click('#pad [data-n="6"]');
assert.match(await get('#payout'),/Maya \+1 Wood/);assert.match(await get('#payout'),/Sam \+2 Wood/);
await click('.person:first-child .build');await click('#types button:last-child');await click('#commit');await key('6');
assert.match(await get('.person:first-child'),/3 produced/);
await key('7');await click('#move');await click('#robberPad [data-n="6"]');
await click('#targets button:nth-child(2)');await click('#apply');
await key('6');assert.doesNotMatch(await get('#payout'),/Maya/);assert.match(await get('#payout'),/Sam/);
await page.reload();assert.deepEqual(await r(),[6,6,7,6]);
await click('#recent button:first-child');await click('.numberGrid [data-n="8"]');
assert.match(await get('#payout'),/Maya \+2 cards/);
await click('#historyButton');await click('.log [data-index="1"]');await click('#remove');await key('Escape');
assert.deepEqual(await r(),[6,7,8]);assert.match(await get('.person:first-child'),/3 produced/);
await click('#block');await click('#clear');
await add('Jordan','6106',false,'4');await add('Alex','359',true,'3');
await page.keyboard.type('85610354478121248669=253768');await key('6');
assert.match(await get('#payout'),/Jordan \+1 card, \+1 Wheat/);
await click('#count');
await click('#bars [data-n="6"]');assert.match(await get('#modal'),/13.9%/);await key('Escape');
const download=page.waitForEvent('download');await click('#export');const file=await download;
const data=fs.readFileSync(await file.path(),'utf8');assert.match(data,/1,6,1,2,0,0/);
await click('#games');await click('[data-id="1"]');await click('#resume');assert.equal(await get('#total'),'11');
await click('#games');await click('[data-id="2"]');await click('#resume');
for(const w of [320,375,390,480,520,760,768,920,921,1280]){
 await page.setViewportSize({width:w,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),w);

}
await click('#newGame');await click('#start');
for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)await click('#pad [data-n="'+(a+b)+'"]');
assert.equal(await get('#total'),'36');assert.equal(await get('#sevens'),'6');
assert.deepEqual(await page.evaluate(()=>stats().count.slice(2)),[1,2,3,4,5,6,5,4,3,2,1]);
assert.equal(await get('#most'),'7');
await click('#percent');
assert.deepEqual(await page.evaluate(()=>Array.from($('bars').children,b=>[b.dataset.actual,b.dataset.expected])),
 [1,2,3,4,5,6,5,4,3,2,1].map(k=>Array(2).fill((100*k/36).toFixed(1)+'%')));
await click('#curveMode');
assert.ok(await page.isVisible('#curve'));
assert.equal(await page.locator('#bars i:visible').count(),0);
const checkCurve=async()=>assert.ok(await page.evaluate(()=>{
 const points=$('curve').querySelector('.line').getAttribute('d').split(' C');
 return points.length===11&&points.every((part,i)=>{
  const [x,y]=part.replace('M','').split(' ').slice(-2).map(Number);
  const height=parseFloat($('bars').children[i].style.getPropertyValue('--actual'));
  return x===5+10*i&&Math.abs(100-y-height)<1e-6;
 });
}),'Session curve must pass through each observed value');
await checkCurve();
// Each of the 36 outcomes appears once, so the theoretical fill must match the observed curve exactly.
const checkOdds=async()=>assert.equal((await page.getAttribute('#expectedArea path','d')).split(' L')[0],
 await page.getAttribute('#curve .line','d'));
await checkOdds();
await click('#toggleExpected');
assert.ok(!await page.isVisible('#expectedArea'));
assert.equal(await page.getAttribute('#toggleExpected','aria-pressed'),'false');
await page.locator('#bars [data-n="7"]').focus();await click('#count');
assert.equal(await page.getAttribute('#chartReadout','data-n'),'7');
await click('#barMode');assert.ok(!await page.isVisible('#curve'));
assert.ok(!await page.isVisible('#expectedArea'));
await click('#toggleExpected');
assert.ok(await page.isVisible('#expectedArea path'));
await checkOdds();
await click('#curveMode');assert.ok(await page.isVisible('#curve'));
await key('2');await checkCurve();await click('#undo');
await click('#toggleExpected');
await page.reload();assert.equal(await get('#total'),'36');
assert.ok(!await page.isVisible('#expectedArea'));
assert.ok(!await page.isVisible('#curve'));
assert.equal(await page.locator('#bars i:visible').count(),11);
assert.equal(await page.getAttribute('#barMode','aria-pressed'),'true');
await click('#toggleExpected');await checkOdds();
await click('#newGame');await click('#start');
assert.equal(await page.locator('#recentPanel').isVisible(),false);
await click('#addPlayer');await page.fill('#playerName','Ash');await key('Enter');
await click('#types button:last-child');
await page.keyboard.type('6d6f11a');await key('Backspace');await page.keyboard.type('g12');await key('Enter');
assert.deepEqual(await r(),[]);
assert.deepEqual(await page.evaluate(()=>players()[0].builds[0].tiles.map(t=>[t.n,t.r])),[[6,3],[6,4],[12,5]]);
await key('6');assert.match(await get('#payout'),/Ash \+2 Sheep, \+2 Wheat/);
await click('.build [data-tile="1"]');await key('s');await key('Enter');
assert.match(await get('#payout'),/Ash \+2 Sheep, \+2 Wheat/);
await key('6');assert.match(await get('#payout'),/Ash \+2 Brick, \+2 Sheep/);
await click('.build [data-tile="0"]');await key('a');await key('Escape');
await page.reload();
assert.deepEqual(await page.evaluate(()=>players()[0].builds[0].tiles.map(t=>[t.n,t.r])),[[6,3],[6,2],[12,5]]);
await click('.produced');assert.match(await get('#modal'),/Sheep/);assert.match(await get('#modal'),/Wheat/);await key('Escape');
await click('.build [data-tile="1"]');
for(const [width,height] of [[320,568],[375,667],[480,720],[768,880],[1280,800]]){
 await page.setViewportSize({width,height});
 assert.ok(await page.evaluate(()=>modal.scrollWidth<=modal.clientWidth&&modal.scrollHeight<=modal.clientHeight));
}
await key('Escape');
await page.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})});
await page.reload();await key('8');assert.match(await get('#saveState'),/Unsaved/);assert.equal(await get('#total'),'1');
assert.deepEqual(errors,[]);
console.log('PASS keypad, resource keys, duplicate numbers, player setup, production, upgrade timing, robber, corrections, CSV, games, sizes, distribution, reload, blocked storage');
}finally{await browser.close()}
})()
