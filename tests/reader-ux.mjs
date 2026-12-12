import assert from 'node:assert/strict';
import {browserType,browserName} from './browser-compat.mjs';
import {serveSites} from './site-server.mjs';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const output=resolve('test-results',browserName,'reader-ux');
await mkdir(output,{recursive:true});
const fixtures=await mkdtemp(resolve(output,'fixture-'));
const server=await serveSites({app:resolve('dist')});
const browser=await browserType.launch({headless:true});
const p=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block',viewport:{width:320,height:568}});
const errors=[],failed=[];
p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(5500);
const check=(ok,name,details)=>{console.log(ok?'PASS':'FAIL',name,details);if(!ok)failed.push(name)};
const click=sel=>p.locator(sel).click();
const size=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForFunction(w=>innerWidth===w,width);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))};
const list=()=>p.evaluate(()=>{
 const container=document.querySelector('.library-scroll'),bottom=document.querySelector('.sidebar-bottom');
 const r=container.getBoundingClientRect(),clipped=getComputedStyle(container).overflowY!=='visible';
 const end=clipped?r.bottom:container.lastElementChild.getBoundingClientRect().bottom;
 const visible=[...document.querySelectorAll('#user-files button')].filter(el=>{
   const q=el.getBoundingClientRect();return q.top>=r.top-1&&q.bottom<=Math.min(r.bottom,innerHeight)+1&&el.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))
 }).length;
 return {gap:Math.round(bottom.getBoundingClientRect().top-end),visible,overflow:document.querySelector('#sidebar').scrollWidth-document.querySelector('#sidebar').clientWidth};
});
const file=(name,content)=>({name,mimeType:'text/markdown',buffer:Buffer.from(content)});
try{
 await p.goto(server.origin+'/app/');await p.waitForSelector('#library-status[data-state=saved]');
 await click('#sidebar-toggle');
 let m=await list();check(m.gap>=-1&&m.overflow<=1,'Empty library instructions stay clear of backup actions',m);
 await size(640,320);
 const focusedInView=()=>p.evaluate(()=>{const el=document.activeElement,r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))});
 await p.keyboard.press('Shift+Tab');
 check(await focusedInView()&&await p.locator('#support-button:focus').count()===1,'Drawer keyboard wrap keeps the last action in view',await p.evaluate(()=>document.activeElement.id));
 await p.keyboard.press('Tab');
 check(await focusedInView()&&await p.locator('#sidebar-close:focus').count()===1,'Tab back to close keeps focus visible',await p.evaluate(()=>document.activeElement.id));
 await p.keyboard.press('Escape');await size(320,568);
 const chapter='W'.repeat(90);
 const docs=Array.from({length:12},(_,i)=>file('Note-'+i+'.md','# Note '+i+'\n\n## '+chapter+'\n\n'+('A paragraph of text.\n\n').repeat(45)+'## End'));
 await p.locator('#file-input').setInputFiles(docs);await p.waitForSelector('#document h1:has-text("Note 0")');
 await click('#sidebar-toggle');m=await list();check(m.gap>=-1&&m.overflow<=1,'Long lists never paint over the drawer controls',m);
 await p.keyboard.press('Escape');await size(1366,768);
 m=await list();check(m.visible>=5,'At least five full rows fit at laptop height',m);
 await p.mouse.move(650,550);await p.mouse.wheel(0,680);await p.waitForFunction(()=>scrollY>200);
 const toc=await p.evaluate(()=>{const t=document.querySelector('#toc');return {extra:t.scrollWidth-t.clientWidth,gap:t.getBoundingClientRect().top-document.querySelector('.reading-toolbar').getBoundingClientRect().bottom}});
 check(toc.gap>=0&&toc.extra<=1,'Desktop contents clear toolbar and wrap unbroken headings',toc);
 await click('#paste-button');await click('#paste-submit');
 const feedback=()=>p.evaluate(()=>{const el=document.querySelector('#paste-dialog [role=alert]:not(:empty)')||document.querySelector('#toast'),r=el.getBoundingClientRect();return {text:el.textContent,painted:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),focus:document.activeElement.id}});
 let info=await feedback();check(info.painted&&info.focus==='paste-content'&&info.text.includes('貼上'),'Empty paste explains the error in the open dialog',info);
 await p.fill('#paste-content','# Draft');await p.fill('#paste-name','bad:name');await click('#paste-submit');
 info=await feedback();check(info.painted&&info.focus==='paste-name'&&info.text.includes('檔名'),'Name error visible while draft is editable',info);
 await p.fill('#paste-name','Saved');await p.press('#paste-name','Enter');
 await p.locator('#document h1:has-text("Draft")').waitFor({timeout:1600}).catch(()=>{});
 check(await p.locator('#document h1').textContent()==='Draft','Enter in filename saves instead of silently closing',await p.locator('#current-file').innerText());
 if(await p.locator('#paste-dialog').isVisible())await p.keyboard.press('Escape');
 await click('#paste-button');check(await p.inputValue('#paste-content')===''&&!await p.inputValue('#paste-name').then(v=>v==='Saved'),'New paste after save starts empty',await p.inputValue('#paste-name'));
 await p.fill('#paste-content','Unfinished');await p.keyboard.press('Escape');await click('#paste-button');
 check(await p.inputValue('#paste-content')==='Unfinished','Cancelling keeps the unsaved draft in the current page',await p.inputValue('#paste-content'));
 await p.keyboard.press('Escape');
 for(const name of ['group-a','group-b']){
   await mkdir(resolve(fixtures,name));
   await writeFile(resolve(fixtures,name,'notes.md'),'# '+name);
 }
 const [chooser]=await Promise.all([p.waitForEvent('filechooser'),click('#folder-button')]);await chooser.setFiles(fixtures);
 await p.waitForFunction(()=>document.querySelectorAll('#user-files [title$="/notes.md"]').length===2);
 await p.fill('#file-search','notes.md');
 const rows=await p.locator('#user-files button').allInnerTexts();
 check(rows.length===2&&rows.some(s=>s.includes('group-a'))&&rows.some(s=>s.includes('group-b')),'Same filenames have visible folder labels',rows);
 check(await p.innerText('#file-count')==='2 / 15','Search count reflects matching user documents',await p.innerText('#file-count'));
 await p.fill('#file-search','missing-result');await p.waitForSelector('#empty-files');
 check(await p.isHidden('#first-use')&&await p.isHidden('#demo-section'),'Empty search does not show unrelated setup or examples',await p.innerText('#empty-files'));
 await p.fill('#file-search','');await p.waitForSelector('#library-status[data-state=saved]');
 await size(390,844);await click('#sidebar-toggle');await click('#paste-button');await p.fill('#paste-content','');await click('#paste-submit');
 info=await feedback();check(info.painted&&info.focus==='paste-content','Mobile error and field visible together',info);
 await p.fill('#paste-content','# Final');await click('#paste-submit');await p.waitForSelector('#document h1:has-text("Final")');
 check(await p.isHidden('#sidebar')&&await p.isHidden('#paste-dialog'),'Button submission returns to reading',await p.innerText('#current-file'));
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[],browserName+' UX regressions');
}finally{await browser.close();await server.close()}

