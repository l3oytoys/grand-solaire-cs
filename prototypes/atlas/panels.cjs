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
  const lightBase='rgb(246, 245, 242)',darkBase='rgb(20, 20, 22)'
  const darkButton=['rgb(230, 197, 145)','rgb(37, 29, 20)'],lightButton=['rgb(34, 34, 34)','rgb(255, 255, 255)']
  const lightSelection='rgb(244, 235, 220)',darkSelection='rgb(64, 53, 40)'
  assert.equal(await run('matchMedia("(hover:hover) and (pointer:fine)").matches'),false)
  await p.locator('.floorLine[onclick="switchFloor(11)"]').tap()
  assert.equal(await run('F'),11)
  await p.locator('.floorLine[onclick="switchFloor(10)"]').tap()
  assert.equal(await run('F'),10)
  assert.deepEqual(await colors('.resume'),darkButton)
  assert.equal((await colors('nav .active'))[0],darkSelection)
  await run('chooseRoom(roomNo(1002));checklist()')
  assert.deepEqual(await colors('#dlg .titleRow'),['rgb(27, 27, 30)','rgb(238, 237, 233)'])
  assert.deepEqual(await colors('.choiceZone .cta'),darkButton)
  assert.equal(await run('getComputedStyle(dlg).backgroundColor'),darkBase)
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
  await run('chooseRoom(roomNo(1002))')
  await p.emulateMedia({reducedMotion:'reduce'})
  for(const colorScheme of ['light','dark']){
   await p.emulateMedia({colorScheme,reducedMotion:'reduce'})
   await p.waitForFunction(s=>document.documentElement.dataset.theme===s,colorScheme)
   assert.deepEqual(await colors('.choiceZone .cta'),colorScheme==='dark'?darkButton:lightButton)
   for(const width of [320,390,538,1280]){
    await p.setViewportSize({width,height:width===320?628:820})
    for(const cmd of ['checklist()','menu()','find()','chooseFloor()','areaList("ครัว")','edit(R,5,"x")','detailsFor(R,5)','gallery()','buildingFile()']){
     await run(cmd)
     assert.equal(await run('dlg.getAnimations({subtree:true}).length'),0)
     assert.ok(await run("dlg.open && dlg.scrollWidth<=dlg.clientWidth+1 && document.querySelector('.sheetContent').scrollWidth<=document.querySelector('.sheetContent').clientWidth+1"),cmd+width)
     assert.equal(await run('getComputedStyle(dlg).backgroundColor'),colorScheme==='dark'?darkBase:lightBase)
    }
   }
  }
  await run('menu();void resetDemo()')
  await p.locator('#decision button').first().click()
  await p.locator('#decision').waitFor({state:'detached'})
  await p.setViewportSize({width:390,height:844})
  await run('dlg.close();chooseRoom(roomNo(1002))')
  await p.locator('.themeSwitch').tap()
  assert.equal(await run('ru().u'),'1002')
  assert.deepEqual(await colors('.choiceZone .cta'),lightButton)
  await p.reload()
  assert.deepEqual(await colors('.resume'),lightButton)
  await p.goto('http://localhost:4111/gs-crew-field.html')
  await p.locator('.direct.finish').first().waitFor()
  assert.equal(await run('document.documentElement.dataset.theme'),'dark')
  for(const width of [320,360,390,768,1280]){
   await p.setViewportSize({width,height:844})
   assert.ok(await run("document.body.scrollWidth<=innerWidth&&document.querySelector('.tools').getBoundingClientRect().right<=innerWidth"),'crew header '+width)
  }
  await p.setViewportSize({width:390,height:844})
  await p.locator('[data-act=flipDeck]').tap()
  await swipe('.deckCard .engrave',-110,0)
  assert.equal(await run('deckRoom'),'u1002')
  for(const colorScheme of ['dark','light']){
   await p.emulateMedia({colorScheme})
   await p.waitForFunction(s=>document.documentElement.dataset.theme===s,colorScheme)
   assert.equal((await colors('#dock button.selected'))[0],colorScheme==='dark'?darkSelection:lightSelection)
   for(const cmd of ['jobPick()', "room2('u1002')","job2('22')"]){
    await run(cmd)
    assert.equal(await run('getComputedStyle(sheet).backgroundColor'),colorScheme==='dark'?darkBase:lightBase)
   }
  }
  await p.locator('.handle button').tap()
  assert.equal(await run('sheetKind'),'room')
  await swipe('.handle h2',0,130)
  await p.locator('#sheet').waitFor({state:'hidden'})
  await p.locator('.themeSwitch').tap()
  assert.equal(await run('deckRoom'),'u1002')
  await p.reload()
  await p.locator('.themeSwitch').waitFor()
  assert.equal(await run('document.documentElement.dataset.theme'),'dark')
  assert.deepEqual(errors,[])
  console.log('PASS dialogs, both schemes, reduced motion, touch targets, drag, swipe, Escape, backdrop, nested navigation')
 }finally{await browser.close()}
})()
