const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'..','index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4000);
  const tap=selector=>page.locator(selector).tap();
  const card=(id,selector)=>'[data-person="'+id+'"] '+selector;
  const extra=(id,n)=>tap(card(id,'[data-vp="'+n+'"]'));
  const award=(id,key)=>tap(card(id,'[data-bonus="'+key+'"]'));
  const totals=async(...scores)=>{
   for(const selector of ['#liveScores strong','.quickVP [data-points]']){
    assert.deepEqual(await page.locator(selector).allTextContents(),scores.map(n=>n+' VP'));
   }
  };
  const layout=async()=>{
   for(const width of [320,360,375,390,440,441,450,451,480,580,630,760,761,921,1080,1127,1280]){
    await page.setViewportSize({width,height:width<360?568:850});
    const clipped=await page.evaluate(()=>{
     const nodes=document.querySelectorAll('#finish,#gameTag,#liveScores,.livePlayer,.livePoints,.person,.quickScore,.quickScore button');
     return [...nodes].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.outerHTML.slice(0,100));
    });
    assert.deepEqual(clipped,[],width+'px '+clipped.join(' '));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   }
   await page.setViewportSize({width:390,height:844});
  };
  await page.goto(url);
  assert.ok(await page.isHidden('#liveScores'));
  assert.ok(await page.getByRole('button',{name:'Scorecard',exact:true}).isVisible());
  await page.evaluate(()=>{
   const g=game();
   g.players=['Maya','Finn','Sam','Liv'].map((name,i)=>({id:i+1,name,color:i,builds:[]}));
   g.nextId=5;
   save();
  });
  await totals(0,0,0,0);
  assert.ok(await page.evaluate(()=>$('liveScores').getBoundingClientRect().bottom<=$('pad').getBoundingClientRect().top));
  await layout();
  await page.evaluate(()=>{
   game().players[0].builds.push({city:false,tiles:[{n:8,r:4,blocked:false}]});
   record(8);
  });
  await totals(1,0,0,0);
  await tap(card(1,'[data-build="0"]'));await tap('#types button:last-child');await tap('#commit');
  await totals(2,0,0,0);
  assert.ok(await page.isDisabled(card(1,'[data-vp="-1"]')));
  assert.equal(await page.evaluate(()=>game().score),undefined);
  await tap('#collapse');assert.ok(await page.isVisible('#liveScores'));await tap('#collapse');
  await extra(1,1);await totals(3,0,0,0);
  await extra(1,-1);await totals(2,0,0,0);
  await award(1,'road');await totals(4,0,0,0);
  await award(2,'road');await totals(2,2,0,0);
  await award(2,'army');await totals(2,4,0,0);
  await award(2,'road');await totals(2,2,0,0);
  await extra(2,1);await award(2,'road');
  await page.reload();await totals(2,5,0,0);
  assert.deepEqual(await page.locator('.liveName').allTextContents(),['Maya','Finn','Sam','Liv']);
  assert.equal(await page.locator('#liveScores [role=img]').count(),2);
  assert.ok(await page.evaluate(()=>{
   const restored=readBackup(JSON.stringify({...state,format:'catan-tracker-v1'}));
   return JSON.stringify(restored.games[0].score)===JSON.stringify(game().score);
  }));
  await tap(card(2,'[data-points]'));
  assert.deepEqual(await page.locator('.scoreTotal').allTextContents(),['2 VP','5 VP','0 VP','0 VP']);
  assert.equal(await page.inputValue('[data-score="2"] [data-field=vp]'),'1');
  await tap('#editCounts');
  await page.fill('[data-score="3"] [data-field=road]','6');
  await tap('#draft');await totals(2,3,2,0);
  await award(3,'road');await totals(2,3,0,0);
  await page.evaluate(()=>{
   const g=game();
   g.players.push({id:g.nextId++,name:'Harper',color:4,builds:[]});
   record(8);
  });
  await extra(5,1);await award(5,'road');await award(5,'army');await totals(2,1,0,0,5);
  assert.match(await page.locator(card(1,'.produced')).textContent(),/3 produced/);
  await layout();
  await tap('#liveScores');await tap('[data-choice=winner][data-pick="5"]');await tap('#finalize');await tap('.close');
  await page.reload();
  assert.ok(await page.isHidden('#liveScores'));
  assert.equal(await page.locator('.quickScore button').count(),0);
  assert.equal(await page.locator(card(5,'.quickScore b')).textContent(),'5 VP');
  assert.match(await page.locator('#finalPanel').textContent(),/Harper won/);
  assert.deepEqual(errors,[]);
  console.log('Dashboard VP, upgrades, award transfers, touch controls, responsive layouts and finished games passed');
 }finally{await browser.close()}
})();
