const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'..','index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(3500);
  const tap=s=>page.locator(s).tap();
  const remove=id=>tap('[data-person="'+id+'"] [data-remove-player]');
  const names=async expected=>assert.deepEqual(await page.locator('#people strong').allTextContents(),expected);
  const fits=async()=>{
   for(const width of [320,360,375,441,631,690,768,1080,1280]){
    await page.setViewportSize({width,height:width<360?568:812});
    const clipped=await page.evaluate(()=>{
     const root=modal.open?modal:$('players');
     const items=root.querySelectorAll('.person,.palette,.scoreRow,.pickRow,.choices');
     return [root,...items].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.outerHTML.slice(0,115));
    });
    assert.deepEqual(clipped,[],'Clipped at '+width+'px '+clipped.join(' '));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   }
   await page.setViewportSize({width:375,height:812});
  };
  await page.goto(url);await names([]);await fits();
  await tap('#newGame');await page.fill('#playerNames','Maya, Finn');await tap('#cancel');await names([]);
  await tap('#newGame');await fits();
  await page.fill('#playerNames','Maya, '+'x'.repeat(23));await tap('#start');
  assert.ok(await page.locator('#playerNames').evaluate(el=>el.validity.customError));
  await names([]);
  await page.fill('#playerNames',' Maya ,Finn, ,Sam,Liv, Eli ');await tap('#start');
  const four=['Maya','Finn','Sam','Liv'];
  await names([...four,'Eli']);await fits();
  assert.deepEqual(await page.evaluate(()=>players().map(p=>p.color)),[0,1,2,3,4]);
  await page.reload();await names([...four,'Eli']);
  await remove(5);await names(four);
  await tap('#finish');await fits();
  await tap('[data-choice=road][data-pick="1"]');
  await tap('[data-choice=army][data-pick="2"]');
  await tap('[data-score="1"] [data-step="1"]');
  assert.deepEqual(await page.locator('.scoreTotal').allTextContents(),['3 VP','2 VP','0 VP','0 VP']);
  await tap('#draft');await page.reload();
  await remove(1);await tap('#cancel');await names(four);
  await remove(1);await tap('#confirm');await names(four.slice(1));
  assert.deepEqual(await page.evaluate(()=>[game().score.road,game().score.army]),[null,2]);
  await tap('#newGame');await tap('#start');await names([]);
  await tap('#addPlayer');await page.fill('#playerName','Kai');
  await tap('.palette [data-color="4"]');await tap('#playerForm .primary');await tap('.close');
  await page.reload();await names(['Kai']);
  assert.equal(await page.evaluate(()=>players()[0].color),4);
  assert.deepEqual(errors,[]);
  console.log('Player setup, removal, scores and responsive layout passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
