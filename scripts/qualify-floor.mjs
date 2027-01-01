import puppeteer from 'puppeteer-core';
import {serve} from '../src/server.mjs';
import assert from 'node:assert/strict';
const id=process.argv[2];
assert(id&&process.env.CHROME,'Provide a captioned run ID and CHROME executable');
const server=await serve({port:0});
let browser;
try{
 browser=await puppeteer.launch({executablePath:process.env.CHROME,headless:true});
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForSelector('.run');
 await page.evaluate(id=>[...document.querySelectorAll('.run')].find(e=>e.title===id).click(),id);
 await page.waitForSelector('video track');
 await page.waitForFunction(()=>document.querySelector('#links img')?.naturalWidth>0);
 await page.click('#links button');
 for(const width of [1280,390]){
  await page.setViewport({width,height:860});
  const result=await page.evaluate(()=>({overflow:document.body.scrollWidth-innerWidth,shots:document.querySelectorAll('#links button').length,status:document.querySelector('#notice').textContent}));
  console.log(result);
  assert(result.shots>0&&result.overflow<=0&&result.status.includes('Recorded review'));
 }
 assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close()}
