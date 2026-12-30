const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'..','index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(3500);
  const tap=s=>page.locator(s).tap(),get=s=>page.locator(s).innerText();
  const numbers=async s=>(await page.locator(s).allTextContents()).map(Number);
  const totals=async expected=>{
   assert.deepEqual(await numbers('#resourceTotals .materialCount b'),expected);
   assert.equal(await get('#resourceTotals .resourceTitle small'),expected.reduce((a,b)=>a+b,0)+' cards');
  };
  async function fits(){
   for(const width of [320,360,375,390,460,685,691,767,900,901,1051,1280]){
    await page.setViewportSize({width,height:width<360?568:812});
    const overflow=await page.evaluate(()=>['#resourceTotals','#reviewResources','#modal','.materialTable','#resourceDetail',
     '#resourceTotals .resourceList','#reviewResources .resourceList'].filter(selector=>{
     const el=document.querySelector(selector);
     return el&&el.clientWidth&&el.scrollWidth>el.clientWidth+1;
    }));
    assert.deepEqual(overflow,[],'Overflow at '+width+'px in '+overflow);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   }
   await page.setViewportSize({width:375,height:812});
  }
  await page.goto(url);
  assert.ok(!await page.isVisible('#resourceTotals'));
  await page.evaluate(()=>{
   const g=game();
   g.name='Round 1';
   g.players=['Maya','Eli'].map((name,i)=>({id:i+1,name,color:i,builds:[{city:false,
    tiles:(i?[[8,2],[5,5],[6,0]]:[[8,3],[8,4],[6,1]]).map(([n,r])=>({n,r,blocked:false}))}]}));
   g.nextId=3;save();
  });
  await totals([0,0,0,0,0]);
  await tap('#resourceTotals');assert.match(await get('.resourceStats'),/No rolls yet/);await tap('.close');
  await page.keyboard.type('86');
  await totals([1,1,1,1,0,1]);
  await tap('[data-person="1"] .build');await tap('#types button:last-child');await tap('#commit');
  await tap('[data-person="2"] [data-tile="2"]');await page.keyboard.press('a');await tap('#commit');
  await totals([1,1,1,1,0,1]);
  await page.keyboard.type('8');
  await totals([1,2,3,3,0,1]);
  await tap('#block');await page.keyboard.type('8d');await tap('#apply');
  await page.keyboard.type('8');
  await totals([1,3,3,5,0,1]);
  await tap('#block');await tap('#clear');await page.keyboard.type('6');
  await totals([4,3,3,5,0,1]);
  await tap('#undo');await totals([1,3,3,5,0,1]);
  await tap('#historyButton');await tap('.log [data-index="0"]');await tap('.numberGrid [data-n="5"]');await tap('.close');
  await totals([1,2,2,4,1,1]);
  await page.keyboard.type('77777768');
  await page.reload();await totals([4,3,4,6,1,1]);
  await tap('#collapse');await tap('#resourceTotals');
  assert.equal(await get('.resourceStats strong'),'19 cards');
  assert.equal(await get('.resourceStats span'),'1.58 per roll');
  assert.equal(await get('[data-resource="4"] small'),'31.6%');
  assert.deepEqual(await numbers('.materialRow b'),[4,3,4,6,1,1]);
  assert.deepEqual(await page.locator('.materialTable tbody tr').evaluateAll(rows=>rows.map(row=>[...row.cells].map(c=>c.innerText))),
   [['Maya','3','–','4','6','–','–','13'],['Eli','1','3','–','–','1','1','6']]);
  await fits();
  await tap('[data-limit="10"]');
  assert.deepEqual(await numbers('.materialRow b'),[3,3,4,6,0]);
  await tap('[data-limit="1"]');
  assert.deepEqual(await numbers('.materialRow b'),[0,1,2,2,0]);
  await tap('[data-limit="12"]');assert.equal(await get('.resourceStats strong'),'19 cards');
  await tap('.close');
  const downloading=page.waitForEvent('download');await tap('#export');
  const lines=(await fs.readFile(await (await downloading).path(),'utf8')).trim().split(/\r?\n/);
  assert.match(lines[0],/Wood,Brick,Sheep,Wheat,Ore,Unspecified$/);
  assert.equal(lines[1],'1,5,0,1,0,0,0,0,1,0');
  assert.equal(lines[2],'2,6,1,1,1,0,0,0,0,1');
  assert.equal(lines[4],'4,8,2,1,0,1,0,2,0,0');
  assert.equal(lines[12],'12,8,4,1,0,1,2,2,0,0');
  await tap('#collapse');await tap('[data-person="2"] [data-edit]');await tap('#removePerson');await tap('#confirm');
  await totals([4,3,4,6,1,1]);
  await tap('#finish');await tap('#finalize');
  assert.deepEqual(await numbers('#reviewResources .materialCount b'),[4,3,4,6,1,1]);
  await fits();await tap('#reviewResources');assert.equal(await get('.resourceStats strong'),'19 cards');
  await tap('#backSummary');await tap('.close');
  await tap('#newGame');await tap('#start');await page.keyboard.type('3');
  await tap('#games');await tap('[data-id="1"]');await tap('#reviewResources');
  assert.equal(await get('.resourceStats strong'),'19 cards');
  assert.equal(await get('.materialTable tbody tr:last-child th'),'Eli');
  await tap('[data-limit="1"]');assert.deepEqual(await numbers('.materialRow b'),[0,1,2,2,0]);
  await tap('#backSummary');await tap('.close');
  assert.equal(await get('#total'),'1');
  // Six columns of triple-digit totals should still fit on a phone.
  await page.evaluate(()=>{
   const g=game();
   g.players=Array.from({length:4},(_,i)=>({id:i+1,color:i,name:'Long player name '+i,
    builds:[0,1].map(id=>({city:true,tiles:[0,1,2].map(n=>({n:6,r:id*3+n,blocked:false}))}))}));
   g.nextId=5;
   for(let j=0;j<18;j++){snapshot();g.rolls.push(6)}
   save();
  });
  await totals([144,144,144,144,144,144]);
  await tap('#resourceTotals');await fits();await tap('.close');
  await page.evaluate(()=>reviewSession(game()));await fits();
  assert.deepEqual(errors,[]);
  console.log('PASS resource totals by game, player and period, upgrades, corrections, robber, removed players, CSV and past sessions');
 }finally{await browser.close()}
})();
