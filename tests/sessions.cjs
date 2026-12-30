const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'..','index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try{
  const errors=[];
  async function newPage(){
   const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   page.setDefaultTimeout(3500);
   page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
   await page.goto(url);
   return page;
  }
  const page=await newPage();
  const tap=s=>page.locator(s).tap(),get=s=>page.locator(s).innerText();
  const stored=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('rollkeeper.games.v1')));
  const gameName='Friday <night> & chips';
  const nameGame=async(selector,name)=>{
   await tap(selector);await page.fill('#sessionName',name);await tap('#start');
  };
  // A game from the original file, including two different 3 Wheat settlements.
  await page.evaluate(()=>{
   const b=(city,...tiles)=>({city,tiles:tiles.map(([n,r,blocked=false])=>({n,r,blocked}))});
   const players=[
    {id:1,name:'Maya',color:1,builds:[b(true,[5,4,true],[3,3],[6,1])]},
    {id:2,name:'Finn',color:0,builds:[b(false,[3,4],[6,4],[8,2]),b(false,[3,4],[5,4],[12,5])]},
    {id:3,name:'Jules',color:3,builds:[b(false,[3,1],[4,5],[5,4])]},
    {id:4,name:'Liv',color:2,builds:[b(false,[5,4],[10,5],[10,5]),b(true,[4,0],[8,0])]}
   ];
   const g={id:1,date:Date.now(),rolls:[5,7],players,turns:[1,1],boards:[[],players],nextId:5};
   localStorage.setItem('rollkeeper.games.v1',JSON.stringify({active:1,games:[g]}));
  });
  const original=await stored(page);await page.reload();
  assert.deepEqual(await stored(page),original);
  assert.match(await page.title(),/^Catan Tracker$/);
  await tap('#robber');
  assert.equal(await page.locator('#targets [aria-pressed=true]').count(),1);
  await tap('#robberPad [data-n="3"]');
  assert.equal(await page.locator('#apply').isVisible(),false);
  assert.deepEqual(await page.locator('#robberMaterials button').allTextContents(),['Wood','Sheep','Wheat']);
  await tap('#robberMaterials [data-r="4"]');
  assert.equal(await page.locator('#targets button').count(),2);
  assert.match(await get('#targets'),/Finn/);assert.doesNotMatch(await get('#targets'),/Maya|Jules/);
  await tap('#targets button:first-child');await tap('.close');
  assert.deepEqual(await stored(page),original);
  await tap('#block');await page.keyboard.type('3f');
  await tap('#targets button:first-child');await tap('#apply');
  assert.match(await get('#payout'),/3 Wheat.*Finn/);
  await tap('#pad [data-n="3"]');
  assert.match(await get('#payout'),/Maya \+2 Sheep/);assert.match(await get('#payout'),/Finn \+1 Wheat/);
  assert.match(await get('#payout'),/Jules \+1 Wood/);
  await page.reload();await tap('#block');
  assert.equal(await page.locator('#targets [aria-pressed=true]').count(),1);
  await tap('#robberPad [data-n="5"]');
  assert.equal(await page.locator('#targets [aria-pressed=true]').count(),4);
  assert.equal(await get('#apply'),'Block 5 Wheat');
  for(const [width,height] of [[320,568],[375,667],[390,844],[480,720],[768,880],[1280,800]]){
   await page.setViewportSize({width,height});
   assert.ok(await page.evaluate(()=>modal.scrollWidth<=modal.clientWidth&&modal.scrollHeight<=modal.clientHeight));
  }
  await tap('#targets button:nth-child(2)');await tap('#apply');
  await tap('#pad [data-n="5"]');
  assert.match(await get('#payout'),/Finn \+1 Wheat/);assert.doesNotMatch(await get('#payout'),/Liv|Jules|Maya/);
  await tap('#pad [data-n="7"]');await tap('#move');await tap('#clear');
  assert.match(await get('#payout'),/Desert.*Nobody blocked/);
  assert.equal(await page.locator('.tile.blocked').count(),0);
  await page.reload();assert.match(await get('#block'),/Desert/);
  await tap('#pad [data-n="5"]');
  assert.match(await get('#payout'),/Maya \+2 Wheat/);assert.match(await get('#payout'),/Liv \+1 Wheat/);
  // Two identical faces at one building produce one card after blocking one of them.
  await tap('#block');await page.keyboard.type('10');await page.keyboard.press('Enter');
  await tap('#pad [data-n="10"]');assert.match(await get('#payout'),/Liv \+1 Ore/);
  await tap('#block');await tap('#robberPad [data-n="4"]');await tap('#robberMaterials [data-r="5"]');
  assert.equal(await page.locator('#targets [aria-pressed=true]').count(),1);
  await tap('#apply');await tap('#pad [data-n="4"]');assert.match(await get('#payout'),/Liv \+2 cards/);
  await tap('#block');await tap('#robberPad [data-n="2"]');await tap('#apply');
  await tap('#pad [data-n="4"]');assert.match(await get('#payout'),/Jules \+1 Ore/);
  const past=await page.evaluate(()=>payouts(0).map(x=>x.name));
  assert.deepEqual(past,['Finn','Jules','Liv']);
  await nameGame('#saveGame',gameName);
  for(const width of [320,350,360,369,370,375,390,414,450,451,480,560,581,760,761,920,1280]){
   await page.setViewportSize({width,height:812});
   assert.ok(await page.evaluate(()=>{
    const nav=document.querySelector('nav'),brand=nav.querySelector('.brand'),box=nav.getBoundingClientRect();
    return document.documentElement.scrollWidth===innerWidth&&
     brand.getBoundingClientRect().right+4<=$('saveGame').getBoundingClientRect().left&&
     $('newGame').getBoundingClientRect().right<=box.right+1;
   }),'Header controls at '+width);
  }
  await page.reload();assert.equal(await page.locator('#gameName').textContent(),gameName);
  const first=(await stored(page)).games[0];
  await nameGame('#newGame','Game two');await tap('#pad [data-n="8"]');
  await page.setViewportSize({width:375,height:812});
  await tap('#games');
  assert.match(await get('#sessionList'),/Previous sessions/);
  await tap('[data-id="1"]');
  assert.equal(await get('#modalTitle'),gameName);
  assert.equal(await get('.reviewStats b:first-child >> nth=0'),String(first.rolls.length));
  assert.equal(await page.locator('.miniChart span').count(),11);
  assert.equal(await page.locator('.reviewPlayer strong').first().innerText(),'4');
  assert.equal((await stored(page)).active,2);
  await tap('.close');assert.equal(await get('#total'),'1');
  await tap('#games');await tap('[data-id="1"]');await tap('#resume');
  await page.reload();assert.deepEqual((await stored(page)).games[0],first);
  assert.equal((await stored(page)).active,1);
  await tap('#games');
  const file=page.waitForEvent('download');await tap('#backup');
  const download=await file;
  assert.match(download.suggestedFilename(),/^catan-tracker-.*[.]json$/);
  const buffer=await fs.readFile(await download.path());
  assert.equal(JSON.parse(buffer).format,'catan-tracker-v1');
  const payload={name:'backup.json',mimeType:'application/json',buffer};
  const fresh=await newPage();
  const restore=async(p,file,message)=>{
   await p.locator('#backupFile').setInputFiles(file);
   await p.locator('#sessionHint').filter({hasText:message}).waitFor();
  };
  await fresh.locator('#games').tap();await restore(fresh,payload,'Imported 2 games');
  await fresh.reload();assert.deepEqual(await stored(fresh),await stored(page));
  await fresh.locator('#games').tap();await restore(fresh,payload,'No new sessions');
  const legacy=JSON.parse(buffer);legacy.format='algo-catan-time-v1';
  const old=await newPage();await old.locator('#games').tap();
  await restore(old,{...payload,buffer:Buffer.from(JSON.stringify(legacy))},'Imported 2 games');
  assert.deepEqual(await stored(old),await stored(page));
  const broken=JSON.parse(buffer);broken.games[0].turns[0]=99;
  await restore(fresh,{...payload,buffer:Buffer.from(JSON.stringify(broken))},'Could not read');
  assert.deepEqual(await stored(fresh),await stored(page));
  const merging=await newPage();
  await merging.keyboard.type('612');await merging.locator('#games').tap();
  await restore(merging,payload,'Imported 2 games');
  await restore(merging,payload,'No new sessions');
  const merged=await stored(merging);
  assert.equal(merged.active,1);assert.deepEqual(merged.games[0].rolls,[6,12]);
  assert.equal(merged.games.length,3);assert.equal(new Set(merged.games.map(g=>g.id)).size,3);
  assert.deepEqual(errors,[]);
  console.log('PASS legacy saves, grouped robber and exceptions, Desert, missing resources, keyboards, saved games, previews, resume, backup, import, conflict handling and narrow screens');
 }finally{await browser.close()}
})();
