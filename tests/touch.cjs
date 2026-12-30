const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch();
try{
const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true});
page.setDefaultTimeout(3000);
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
await page.goto(require('node:url').pathToFileURL(require('node:path').join(__dirname,'..','index.html')).href);
const tap=s=>page.locator(s).tap(),get=s=>page.locator(s).innerText();
await tap('#addPlayer');await page.fill('#playerName','Amy');await tap('#playerForm .primary');
const palette=page.locator('#materials');
const choose=name=>palette.getByRole('button',{name,exact:true}).tap();
const initial=await palette.boundingBox();
assert.equal(await page.locator('select').count(),0);
assert.equal(await palette.locator('button:visible').count(),5);
await tap('#neighborPad [data-n="6"]');await tap('#neighborPad [data-n="8"]');await tap('#neighborPad [data-n="10"]');
assert.equal(await get('#resourceFor'),'Resource for 6');
await choose('Brick');assert.equal(await get('#resourceFor'),'Resource for 8');
await choose('Sheep');assert.equal(await get('#resourceFor'),'Resource for 10');
await choose('Wheat');
assert.deepEqual(await palette.boundingBox(),initial);

await tap('#commit');await tap('#pad [data-n="6"]');await tap('#pad [data-n="10"]');
assert.match(await get('#payout'),/Amy \+1 Wheat/);
await tap('.produced');assert.match(await get('#modal'),/36.1%/);assert.match(await get('#modal'),/2 of 2/);await tap('.close');
await tap('#collapse');assert.equal(await page.locator('#people').isVisible(),false);
await tap('#bars [data-n="6"]');assert.match(await get('#modal'),/Amy/);assert.match(await get('#modal'),/Brick/);await tap('.close');
await tap('#pad [data-n="6"]');assert.match(await get('#payout'),/Amy \+1 Brick/);

await tap('#collapse');await tap('#undo');assert.equal(await get('#total'),'2');
await tap('.build [data-tile="1"]');
assert.equal(await get('#resourceFor'),'Resource for 8');
assert.equal(await palette.getByRole('button',{name:'Sheep'}).getAttribute('aria-pressed'),'true');
await choose('Ore');await tap('#commit');
await tap('#pad [data-n="8"]');assert.match(await get('#payout'),/Amy \+1 Ore/);
await tap('.build [data-tile="2"]');await tap('#clearResource');await tap('#commit');
await tap('#pad [data-n="10"]');assert.match(await get('#payout'),/Amy \+1 card/);
await tap('.produced');assert.match(await get('#modal'),/Wheat/);await tap('.close');
await tap('[data-build="-1"]');
await choose('Wood');assert.equal(await page.locator('#commit').isDisabled(),true);
await tap('#neighborPad [data-n="8"]');await tap('#commit');
await tap('#pad [data-n="8"]');assert.match(await get('#payout'),/Amy \+1 Wood, \+1 Ore/);
assert.deepEqual(errors,[]);console.log('PASS touch, fixed resource buttons, auto-advance, direct edits, resource-first entry, historic payouts, chart preview, undo');
}finally{await browser.close()}
})()
