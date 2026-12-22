// Exercise actual pointer hit targets on both standalone pages, independently of touch checks.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
 try{
  for(const colorScheme of ['light','dark']){
   const p=await browser.newPage({viewport:{width:1280,height:840},colorScheme,reducedMotion:'reduce'})
   const errors=[]
   p.setDefaultTimeout(4500)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/*',r=>r.fulfill({path:path.resolve(process.argv[2],path.basename(r.request().url())),contentType:'text/html'}))
   const first=s=>p.locator(s).first()
   const style=s=>first(s).evaluate(el=>{
    const c=getComputedStyle(el)
    return [c.backgroundColor,c.color,c.boxShadow,c.borderColor]
   })
   async function hover(s){
    await p.mouse.move(0,0)
    const before=await style(s)
    await first(s).hover()
    assert.ok(await first(s).evaluate(el=>el.matches(':hover')),s)
    assert.notDeepEqual(await style(s),before,s)
   }
   await p.goto('http://localhost:4111/GS-Project.html')
   await p.keyboard.press('Tab')
   assert.ok(await p.evaluate(()=>document.activeElement.matches(':focus-visible')&&getComputedStyle(document.activeElement).outlineStyle==='solid'))
   assert.ok(await first('.floorLine.current').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight))
   const selected=await style('.floorLine.current')
   const floor=n=>'.floorLine[onclick="switchFloor('+n+')"]'
   await hover(floor(11))
   assert.deepEqual(await style('.floorLine.current'),selected)
   assert.notEqual((await style(floor(11)))[0],selected[0])
   await first(floor(11)).click()
   assert.equal(await p.evaluate('F'),11)
   assert.equal(await first(floor(11)).getAttribute('aria-pressed'),'true')
   assert.equal(await p.locator('.unitTile').count(),await p.evaluate('sumList(floor()).items.length'))
   await first(floor(10)).click()
   for(const s of ['.statTiles button','.resume','.unitTile','.themeSwitch','.printScope'])await hover(s)
   await p.getByText('เทียบห้อง',{exact:true}).click()
   await hover('.compare tbody tr:nth-child(2) .cell')
   assert.notDeepEqual(await style('.compare tbody tr:nth-child(2) td:first-child'),await style('.compare tbody tr:first-child td:first-child'))
   await p.evaluate('chooseRoom(roomNo(1002));checklist()')
   await hover('#dlg .areaTile')
   await first('#dlg .areaTile').click()
   await hover('#dlg .zoneItem')
   await p.goto('http://localhost:4111/gs-crew-field.html')
   const finish='.crewRow .direct.finish',camera='.crewRow .camera'
   const cameraBase=await style(camera)
   await hover(finish)
   assert.notEqual((await style(finish))[0],(await style('.crewRow'))[0])
   assert.deepEqual(await style(camera),cameraBase)
   await hover(camera)
   await hover('.crewRow .labelRoom')
   await hover('.workFilters button:not(.chosen)')
   await first('.jobHeading').click()
   await hover('#sheet .picks button:not(.on)')
   assert.deepEqual(errors,[])
   await p.close()
  }
  console.log('PASS desktop pointer and keyboard, floor, rooms, table, dialogs and crew in light and dark')
 }finally{await browser.close()}
})()
