import assert from 'node:assert/strict';
import {browserType,browserName} from './browser-compat.mjs';
import {serveSites} from './site-server.mjs';
import {resolve} from 'node:path';
import {mkdir,mkdtemp} from 'node:fs/promises';
const out=resolve('test-results',browserName,'reimport');
await mkdir(out,{recursive:true});
const profile=await mkdtemp(resolve(out,'profile-'));
const server=await serveSites({app:resolve('dist')});
let context,p;
const errors=[];
const doc=(title='Original',name='meeting.md')=>({name,mimeType:'text/markdown',buffer:Buffer.from('# '+title+'\n\n![Test](mark.svg)\n\n'+Array.from({length:48},(_,i)=>'LINE-'+i+' '+('Reading content. '.repeat(28))).join('\n\n'))});
const image=width=>({name:'mark.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" height="20" width="'+width+'"><rect width="10" height="10" fill="green"/></svg>')});
const select=async files=>{await p.locator('#file-input').setInputFiles(files)};
const saved=()=>p.waitForSelector('#library-status[data-state=saved]');
const ready=async(title,width)=>{await p.waitForFunction(([title,width])=>document.querySelector('#document h1')?.textContent===title&&document.querySelector('#document img')?.naturalWidth===width,[title,width]);await saved()};
const point=()=>p.evaluate(()=>{const a=[...document.querySelectorAll('#document p')].findLast(el=>el.textContent.startsWith('LINE-')&&el.getBoundingClientRect().top<=150);return a?.textContent.split(' ')[0]});
const start=async(offline,url)=>{
 context=await browserType.launchPersistentContext(profile,{headless:true,offline,reducedMotion:'reduce',viewport:{width:390,height:844}});
 p=await context.newPage();p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);await saved();
};
try{
 const cold=browserName==='chromium';
 await start(false,server.origin+'/app/');
 if(cold)await p.waitForSelector('#offline-status[data-state=ready]',{timeout:30000});
 await select([doc(),image(31)]);await ready('Original',31);
 await p.mouse.move(170,460);await p.mouse.wheel(0,1800);await p.waitForFunction(()=>scrollY>320);await p.waitForTimeout(600);await saved();
 const marker=await point();assert(marker);
 const batch=[doc('Other','other.md'),image(33),doc('Revised')];
 await select(batch);
 await p.waitForSelector('#confirm-dialog[open],#user-files button[title="other.md"]',{state:'attached'});
 assert(await p.isVisible('#confirm-dialog'),'Changed files must require confirmation before being written');
 assert(await p.isVisible('#confirm-cancel:focus'));assert.match(await p.innerText('#confirm-message'),/meeting.md/);assert.match(await p.innerText('#confirm-message'),/mark.svg/);
 assert.equal(await p.locator('#user-files button').count(),1);await p.screenshot({path:resolve(out,'confirm.png')});
 await p.keyboard.press('Escape');await p.waitForSelector('#confirm-dialog',{state:'hidden'});
 await ready('Original',31);assert.equal(await point(),marker);
 console.log('PASS Cancel leaves the entire original batch, image, and position untouched');
 if(cold){
   const url=p.url();await context.close();await server.close();await start(true,url);
   await ready('Original',31);await p.waitForTimeout(500);assert.equal(await point(),marker);
   assert.equal(await p.locator('#user-files button').count(),1);
   console.log('PASS Offline cold restart retains the cancelled original and position',marker);
 }
 await p.waitForSelector('#toast',{state:'hidden'});await select([doc(),image(31)]);await p.locator('#toast').filter({hasText:'已開啟'}).waitFor();await p.waitForTimeout(400);assert(!await p.isVisible('#confirm-dialog'));await ready('Original',31);assert.equal(await point(),marker);
 console.log('PASS Unchanged files reopen without interruption or lost progress');
 await select([image(34)]);await p.waitForSelector('#confirm-dialog[open]');await p.click('#confirm-cancel');await ready('Original',31);
 console.log('PASS Image-only conflict also allows cancellation');
 await select(batch);await p.waitForSelector('#confirm-dialog[open]');await p.click('#confirm-accept');await ready('Other',33);
 await p.click('#sidebar-toggle');await p.click('#user-files [title="meeting.md"]');await ready('Revised',33);assert.equal(await p.locator('#user-files button').count(),2);
 assert(await p.evaluate(()=>scrollY<5));console.log('PASS Explicit replacement accepts new text and image and resets obsolete progress');
 await select([doc('X','twice.md'),doc('Y','twice.md')]);await p.locator('#toast').filter({hasText:'相同路徑'}).waitFor();
 assert.equal(await p.locator('#user-files button').count(),2);await ready('Revised',33);console.log('PASS Duplicate input paths cannot silently replace one another');
 assert.deepEqual(errors,[]);
}finally{await context?.close();await server.close()}

