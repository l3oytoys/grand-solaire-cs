const {chromium}=require("playwright"), assert=require("node:assert/strict");
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const url='http://127.0.0.1:3197/easy/'
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true})
 p.setDefaultTimeout(4000)
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>{if(!r.request().url().startsWith(url)){errors.push('external');return r.abort()}return r.continue()})
 await p.goto(url+'?id=site')
 await p.waitForSelector('.hero');assert.match(await p.innerText('.hero'),/3 ใบ/)
 await p.goto(url+'?id=site&room=401&trade=ti')
 await p.click('.editTrade');await p.selectOption('#dest','pa');await p.fill('#why','ทดสอบเท่านั้น');await p.click('[data-act$=":move"]')
 await p.waitForFunction(()=>document.querySelector('.editTrade')?.textContent.includes('เปลี่ยนแล้ว'))
 await p.goto(url+'?id=paint');await p.waitForSelector('.room');assert.equal(await p.locator('.room').count(),2)
 await p.goto(url+'manage/')
 await p.waitForSelector('.person');assert.equal(await p.locator('.person').count(),3)
 await p.goto(url);await p.waitForSelector('.room');assert.equal(await p.locator('.room').count(),1)
 await p.click('[data-act=night]');assert.equal(await p.getAttribute('html','data-theme'),'dark')
 assert.deepEqual(errors,[]);console.log('PASS synthetic crew preview, move, destination, admin, dark mode, local requests only')
 }finally{await b.close()}
})()
