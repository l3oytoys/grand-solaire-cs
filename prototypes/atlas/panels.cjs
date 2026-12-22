// End-to-end checks for the standalone review files. Run separately from field data assertions.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
 try {
  const errors=[],p=await browser.newPage({viewport:{width:390,height:844},colorScheme:'dark',hasTouch:true,isMobile:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(4000)
  await p.route('**/*',r=>r.fulfill({path:path.resolve(process.argv[2],path.basename(r.request().url())),contentType:'text/html'}))
  const run=cmd=>p.evaluate(cmd)
  const panel=p.locator('#dlg')
  const swipe=async(selector,dx,dy)=>{
   const el=p.locator(selector).first()
   await el.scrollIntoViewIfNeeded()
   const {x,y,width,height}=await el.boundingBox()
   const a=x+width*.5,b=y+height*.5
   await p.mouse.move(a,b);await p.mouse.down()
   await p.mouse.move(a+dx,b+dy,{steps:8})
   await p.mouse.up()
  }
  await p.goto('http://localhost:4111/GS-Project.html')
  const colors=(selector)=>p.locator(selector).first().evaluate(el=>{
   const css=getComputedStyle(el)
   return [css.backgroundColor,css.color]
  })
  const gold='rgb(168, 136, 91)',ink='rgb(34, 34, 34)',white='rgb(255, 255, 255)'
  assert.deepEqual(await colors('.front'),[ink,white])
  assert.deepEqual(await colors('.resume'),[gold,ink])
  assert.equal((await colors('nav .active'))[0],'rgb(244, 238, 229)')
  await run('chooseRoom(roomNo(1002));checklist()')
  assert.deepEqual(await colors('#dlg .titleRow'),[white,ink])
  assert.deepEqual(await colors('.choiceZone .cta'),[gold,ink])
  assert.equal(await run('getComputedStyle(dlg).backgroundColor'),'rgb(247, 245, 241)')
  assert.ok(await run('dlg.getAnimations({subtree:true}).length'))
  assert.equal(await panel.locator('.zoneIcon').count(),6)
  await panel.locator('.areaTile').nth(2).tap()
  await panel.locator('.panelPrev').tap()
  await swipe('.titleRow h2',0,130)
  await panel.waitFor({state:'hidden'})
  await swipe('.inspectGrid .display',-95,0)
  assert.equal(await run('ru().u'),'1003')
  await run('checklist()');await p.keyboard.press('Escape')
  await panel.waitFor({state:'hidden'})
  await run('menu()')
  await p.waitForTimeout(340)
  await p.touchscreen.tap(8,10)
  await panel.waitFor({state:'hidden'})
  await p.emulateMedia({reducedMotion:'reduce'})
  for(const colorScheme of ['light','dark']){
   await p.emulateMedia({colorScheme,reducedMotion:'reduce'})
   for(const width of [320,390,538,1280]){
    await p.setViewportSize({width,height:width===320?628:820})
    for(const cmd of ['checklist()','menu()','find()','chooseFloor()','areaList("ครัว")','edit(R,5,"x")','detailsFor(R,5)','gallery()','buildingFile()']){
     await run(cmd)
     assert.equal(await run('dlg.getAnimations({subtree:true}).length'),0)
     assert.ok(await run("dlg.open && dlg.scrollWidth<=dlg.clientWidth+1 && document.querySelector('.sheetContent').scrollWidth<=document.querySelector('.sheetContent').clientWidth+1"),cmd+width)
     assert.equal(await run('getComputedStyle(dlg).backgroundColor'),'rgb(247, 245, 241)')
    }
   }
  }
  await run('menu();void resetDemo()')
  await p.locator('#decision button').first().click()
  await p.locator('#decision').waitFor({state:'detached'})
  await p.setViewportSize({width:390,height:844})
  await p.goto('http://localhost:4111/gs-crew-field.html')
  assert.deepEqual(await colors('.direct.finish'),[gold,ink])
  await p.locator('[data-act=flipDeck]').tap()
  await swipe('.deckCard .engrave',-110,0)
  assert.equal(await run('deckRoom'),'u1002')
  for(const colorScheme of ['dark','light']){
   await p.emulateMedia({colorScheme})
   await p.waitForFunction(s=>document.documentElement.dataset.theme===s,colorScheme)
   assert.equal((await colors('#dock button.selected'))[0],colorScheme==='dark'?'rgb(68, 56, 42)':'rgb(244, 238, 229)')
   for(const cmd of ['jobPick()', "room2('u1002')","job2('22')"]){
    await run(cmd)
    assert.equal(await run('getComputedStyle(sheet).backgroundColor'),colorScheme==='dark'?'rgb(34, 34, 34)':'rgb(247, 245, 241)')
   }
  }
  await p.locator('.handle button').tap()
  assert.equal(await run('sheetKind'),'room')
  await swipe('.handle h2',0,130)
  await p.locator('#sheet').waitFor({state:'hidden'})
  assert.deepEqual(errors,[])
  console.log('PASS dialogs, both schemes, reduced motion, touch targets, drag, swipe, Escape, backdrop, nested navigation')
 }finally{await browser.close()}
})()
