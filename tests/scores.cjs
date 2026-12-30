const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'..','index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try{
  const errors=[];
  async function open(){
   const p=await browser.newPage({viewport:{width:1280,height:910},reducedMotion:'reduce'});
   p.setDefaultTimeout(3500);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
   await p.goto(url);
   return p;
  }
  const page=await open();
  const click=s=>page.locator(s).click(),get=s=>page.locator(s).innerText();
  const score=(id,field)=>'[data-score="'+id+'"] [data-field="'+field+'"]';
  const set=async(id,field,n)=>{
   if(!await page.isVisible(score(id,field)))await click('#editCounts');
   await page.fill(score(id,field),String(n));
  };
  const points=async(...ns)=>assert.deepEqual(await page.locator('.scoreTotal').allTextContents(),ns.map(n=>n+' VP'));
  const fits=async()=>{
   for(const width of [320,360,375,390,441,480,550,630,631,632,640,700,790,1280]){
    await page.setViewportSize({width,height:width<360?568:850});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    assert.ok(await page.evaluate(()=>modal.scrollWidth<=modal.clientWidth),'modal '+width);
    assert.ok(await page.evaluate(()=>!$('reviewActions')||
     document.querySelector('.miniChart').getBoundingClientRect().bottom<=$('reviewActions').getBoundingClientRect().top),
     'Summary actions overlap the chart at '+width);
   }
  };
  const initial=await page.evaluate(()=>{
   const g=game();
   const build=(city,n,r)=>({city,tiles:[{n,r,blocked:false}]});
   g.name='Night 1';
   g.players=['Maya','Finn','Jules','Liv'].map((name,i)=>({id:i+1,name,color:i,builds:[build(false,6,1),build(false,8,2)]}));
   g.nextId=5;
   record(6);g.players[0].builds[0].city=true;record(6);record(8);
   return JSON.stringify(g.boards);
  });
  await click('#finish');await points(3,2,2,2);
  assert.equal(await page.inputValue(score(1,'cities')),'1');
  assert.equal(await page.inputValue(score(1,'settlements')),'1');
  await set(1,'road',4);await set(2,'knights',2);await points(3,2,2,2);
  await set(1,'road',5);await set(2,'knights',3);await points(5,4,2,2);
  await set(3,'knights',3);await set(3,'road',5);await points(3,2,2,2);
  assert.ok(await page.isDisabled('#finalize'));
  await fits();
  await click('[data-choice=road][data-pick="0"]');
  await click('[data-choice=army][data-pick="3"]');await points(3,2,4,2);
  await click('[data-choice=road][data-pick="1"]');await points(5,2,4,2);
  await click('#draft');await page.reload();
  await click('[data-person="1"] [data-build="1"]');await click('#types button:last-child');await click('#commit');
  await click('#finish');await points(6,2,4,2);
  assert.equal(await page.inputValue(score(1,'cities')),'2');
  await set(1,'knights',4);await set(1,'vp',2);await points(10,2,2,2);
  assert.equal(await page.getAttribute('[data-choice=winner][aria-pressed=true]','data-pick'),'1');
  await set(2,'cities',4);await points(10,10,2,2);
  assert.ok(await page.isDisabled('#finalize'));await click('[data-choice=winner][data-pick="1"]');
  await set(2,'settlements',1);await points(10,9,2,2);
  await click('#finalize');await fits();
  assert.equal(await get('.resultTitle'),'Maya won · 10 VP');
  assert.deepEqual(await page.locator('.ranked strong').allTextContents(),['10 VP','9 VP','2 VP','2 VP']);
  assert.match(await get('.ranked >> nth=0'),/4 produced/);
  assert.equal(await page.evaluate(()=>JSON.stringify(game().boards)),initial);
  assert.equal(await page.locator('.miniChart .trace .line').count(),1);
  await click('.close');await page.reload();
  assert.equal(await page.isVisible('#pad'),false);
  assert.equal(await page.isVisible('#addPlayer'),false);
  assert.equal(await page.locator('.cityMark small').count(),2);
  await page.keyboard.type('68');await page.keyboard.press('Backspace');
  assert.equal(await get('#total'),'3');
  await click('#recent [data-index="0"]');assert.match(await get('#modal'),/\+1 Wood/);assert.equal(await page.isVisible('#remove'),false);
  await click('#returnHistory');await click('.log [data-index="1"]');assert.match(await get('#modal'),/\+2 Wood/);await click('.close');
  await click('#showResult');await click('#editScores');await set(2,'cities',3);await click('#finalize');
  assert.deepEqual(await page.locator('.ranked strong').allTextContents(),['10 VP','7 VP','2 VP','2 VP']);
  await click('.close');await click('#newGame');await click('#start');await page.keyboard.type('5');
  await click('#games');assert.match(await get('[data-id="1"]'),/Maya won · 10 VP/);
  await click('[data-id="1"]');await click('#editScores');await set(3,'vp',1);await click('#finalize');await click('#back');
  assert.equal(await page.evaluate(()=>game().id),2);
  const download=page.waitForEvent('download');await click('#backup');
  const buffer=await fs.readFile(await (await download).path());
  const fresh=await open();await fresh.click('#games');
  const restore=async(buffer,expected)=>{
   await fresh.locator('#backupFile').setInputFiles({name:'games.json',mimeType:'application/json',buffer});
   await fresh.locator('#sessionHint').filter({hasText:expected}).waitFor();
  };
  await restore(buffer,'Imported 2 games');await restore(buffer,'No new sessions');
  const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem(storageKey)));
  assert.deepEqual(await saved(fresh),await saved(page));
  const bad=JSON.parse(buffer);bad.games[0].score.rows[1].vp=-1;
  await restore(Buffer.from(JSON.stringify(bad)),'Could not read');
  assert.deepEqual(await saved(fresh),await saved(page));
  await click('[data-id="1"]');await click('#resume');await page.keyboard.type('6');
  assert.equal(await get('#total'),'4');
  assert.match(await get('[data-person="1"] .produced'),/6 produced/);
  await click('#finish');await points(10,7,3,2);await click('.close');
  await click('#newGame');await click('#start');await click('#finish');
  assert.ok(await page.isDisabled('#finalize'));await page.fill('#extraName','A <B> & C');await page.keyboard.press('Enter');
  await set(1,'settlements',2);await set(1,'cities',2);await points(6);await click('#finalize');
  assert.equal(await get('.resultTitle'),'Final scores');
  assert.equal(await get('.ranked .playerLabel'),'A <B> & C');
  assert.equal(await page.evaluate(()=>game().players[0].builds.length),0);
  // Assign awards with no counts, then transfer, clear, save and restore.
  await click('.close');await click('#newGame');await click('#start');await click('#finish');
  for(const name of ['Maya','Finn','Grace','Leo','Eli']){
   if(!await page.isVisible('#extraName'))await click('#scoreAdd');
   await page.fill('#extraName',name);await page.keyboard.press('Enter');
  }
  const choose=(key,id)=>click('[data-choice="'+key+'"][data-pick="'+id+'"]');
  await choose('road',1);await choose('army',2);await points(2,2,0,0,0);
  await choose('road',2);await points(0,4,0,0,0);
  await choose('army',0);await points(0,2,0,0,0);
  await set(2,'vp',5);await click('[data-score="2"] [data-step="1"]');
  await points(0,8,0,0,0);await click('[data-score="2"] [data-step="-1"]');
  await choose('army',3);await choose('winner',2);await points(0,7,2,0,0);await fits();
  await click('#draft');await page.reload();
  assert.match(await get('#liveScores'),/Finn.*7 VP/s);
  assert.equal(await page.locator('#liveScores .glyph-road,#liveScores .glyph-shield').count(),2);
  await click('#liveScores');await points(0,7,2,0,0);
  await click('#finalize');assert.equal(await get('.resultTitle'),'Finn won · 7 VP');
  assert.match(await get('[data-award=road]'),/Finn/);assert.match(await get('[data-award=army]'),/Grace/);
  assert.doesNotMatch(await get('.awardCards'),/0 roads|0 knights/);
  await click('#editScores');await choose('road',0);await choose('winner',0);
  await click('#finalize');assert.equal(await get('.resultTitle'),'Final scores');
  assert.match(await get('[data-award=road]'),/Unclaimed/);
  const exported=page.waitForEvent('download');await click('#back');await click('#backup');
  const savedData=await fs.readFile(await (await exported).path());
  const restored=await open();await restored.click('#games');
  await restored.locator('#backupFile').setInputFiles({name:'games.json',mimeType:'application/json',buffer:savedData});
  await restored.locator('#sessionHint').filter({hasText:'Imported'}).waitFor();
  assert.deepEqual(await saved(restored),await saved(page));
  assert.deepEqual(errors,[]);
  console.log('PASS scorecard, award transfers, point controls, manual winner, thresholds, tied holders, unclaimed bonuses, draft, city counts, winner, read-only summary, edits, resume, past session, backup and validation');
 }finally{await browser.close()}
})();
