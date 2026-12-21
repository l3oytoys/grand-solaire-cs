const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  const open=async file=>{
   const p=await ctx.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>console.log(e.message))
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/*',r=>r.fulfill({path:path.resolve(process.argv[2],file),contentType:'text/html'}))
   await p.goto('http://localhost:4111/'+file);await p.waitForTimeout(680)
   return p
  }
  const crew=await open('gs-crew.html'),cs=await open('GS-CS.html')
  await crew.bringToFront()
  const tap=a=>crew.locator('[data-act="'+a+'"]').first().tap()
  const crewQA=async id=>{
   await crew.waitForTimeout(350)
   for(const width of [320,390,768]){
    await crew.setViewportSize({width,height:width===320?620:844})
    assert.equal(await crew.evaluate(()=>document.body.scrollWidth),width)
   }
   await crew.setViewportSize({width:390,height:844})
   if(process.env.SHOTS)await crew.screenshot({path:path.resolve(process.argv[2],'gs-crew-'+id+'.png')})
  }
  assert.equal(await crew.locator('.crewRow').count(),55)
  assert.equal(await crew.locator('[data-act="fastdone:u1003:22"]').count(),0)
  assert.deepEqual(await crew.evaluate(()=>[FLOORS.length,D.adm,D.teams.length]),[5,false,1])
  await crewQA('floor')
  await tap('flipDeck');await crewQA('room')
  await tap('assembled:u1004:22');await tap('flipDeck')
  assert.match(await crew.locator('#rapid-u1004').innerText(),/ประกอบไว้/)
  await tap('fastdone:u1037:22~2')
  await crew.locator('#rapid-u1037 [data-act^="fastundo:"]').tap()
  await crew.waitForFunction(()=>!Q.length)
  assert.deepEqual(await crew.evaluate(()=>['22','22~2'].map(i=>BY.get('u1037').st[i])),['1','w'])
  await tap('fastnote:u1004:22');await crew.fill('#t','ทดสอบ');await crew.waitForTimeout(500);await tap('send')
  await crew.waitForSelector('#sheet',{state:'hidden'})
  assert.equal(await crew.evaluate(()=>BY.get('u1004').st['22']),'-')
  await tap('floorList');await tap('chooseF:9');await crew.waitForFunction(()=>F2===9)
  await tap('floorList');await tap('chooseF:10')
  await tap('v2:sum');await tap('v2:log');await tap('v2:floor')
  await tap('fastdone:u1004:22')
  assert.equal(await cs.evaluate(()=>rooms.length),2528)
  assert.equal(await cs.evaluate(()=>db.events.length),3)
  for(const width of [320,390,1366]){
   await cs.setViewportSize({width,height:width===320?620:844})
   for(const cmd of ['view(2);toggleVariant(0)','toggleVariant(1)','view(1)','view(3)','view(0)','view(4)','view(5)']){
    await cs.evaluate(cmd)
    assert.equal(await cs.evaluate(()=>document.body.scrollWidth),width)
   }
  }
  await cs.evaluate('view(1)');await cs.locator('.compare td button.sel').first().click()
  await cs.locator('.compare tbody tr:nth-child(3) td:nth-child(5) button').click()
  assert.match(await cs.locator('.deskCompare .side').innerText(),/1003/)
  if(process.env.SHOTS)await cs.screenshot({animations:'disabled',path:path.resolve(process.argv[2],'GS-CS-Desktop.png')})
  await cs.setViewportSize({width:390,height:844})
  await cs.evaluate('chooseRoom(roomNo(1001));toggleVariant(0)')
  if(process.env.SHOTS){await cs.waitForTimeout(450);await cs.screenshot({animations:'disabled',path:path.resolve(process.argv[2],'GS-CS-Mobile.png')})}
  const before=await cs.evaluate('roomsLeft(ru()).length')
  for(let n=0;n<5;n++)await cs.locator('.cta').tap()
  assert.equal(await cs.evaluate('roomsLeft(ru()).length'),before-5)
  await cs.getByText('ข้ามไว้',{exact:true}).tap()
  assert.equal(await cs.evaluate('roomsLeft(ru()).length'),before-5)
  await cs.evaluate('goTask(roomNo(1001),5);detailsFor(R,5)')
  await cs.getByText('เปลี่ยนทีม',{exact:true}).tap()
  await cs.selectOption('#owner','pa');await cs.locator('#confirm').tap()
  assert.equal(await cs.evaluate('owner(R,5)'),'pa')
  await crew.waitForFunction(()=>BY.get('u1004').st['22']==='1',null,{timeout:6500})
  assert.equal(await cs.evaluate('db.events.some(e=>e.n==="ทดสอบ")'),false)
  assert.deepEqual(errors,[]);console.log('PASS: two standalone apps, restricted crew sample, repeat/undo, note, queued completion, floor selection, two layouts, five CS checks, skip, assignment and desktop comparison')
 }finally{await browser.close()}
})()
