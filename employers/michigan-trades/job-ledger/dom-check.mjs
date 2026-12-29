// Optional development check. Provide a local LinkeDOM worker module as the first argument.
import {pathToFileURL} from 'node:url';
const {parseHTML}=await import(pathToFileURL(process.argv[2]));
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('./Job-Ledger.html',import.meta.url),'utf8');
const {document,window}=parseHTML(html);
const $=id=>document.getElementById(id);
const q=sel=>document.querySelector(sel), qa=sel=>Array.from(document.querySelectorAll(sel));
for (const dialog of qa('dialog')) {
 dialog.showModal=()=>{dialog.setAttribute('open','')};
 dialog.close=()=>{dialog.removeAttribute('open')};
}
window.HTMLElement.prototype.scrollIntoView=()=>{};
$('months').checkValidity=()=>true;
const ctx=vm.createContext({document,window:{scrollBy(){}},structuredClone,console});
vm.runInContext(document.querySelector('script').textContent,ctx);
const counts=()=>qa('.count b').map(el=>Number(el.textContent));
const input=(node,val)=>{
 if(node.tagName==='SELECT') node.querySelector('[value="'+val+'"]').selected=true;
 else if(node.type==='checkbox') node.checked=val;
 else node.value=val;
 node.dispatchEvent(new window.Event('input',{bubbles:true}));
};
console.log('initial',counts(),$('list').textContent.trim().slice(0,130));
assert.deepEqual(counts(),[12,2,3,7]);
for(const [index,met] of [[1,2],[2,4],[3,3],[4,4],[5,3],[0,2]]) {
 q('[data-change="'+index+'"]').click();assert.equal(counts()[1],met);
}
console.log('All scenarios OK');
q('[data-change="2"]').click();input($('months'),'12');assert.equal(counts()[1],5);
q('[data-change="0"]').click();
q('[data-filter="ask"]').click();
assert.equal(qa('.job').length,3);
q('[data-filter="all"]').click();
for (const button of qa('[data-ad]')) {
 const key=button.dataset.ad;
 q('[data-ad="'+key+'"]').click(); assert(q('#ad-'+key+' .detail .sourcequote'));
 assert(q('#ad-'+key+' .detail a').href.startsWith('https://'));
 q('[data-ad="'+key+'"]').click();
}
console.log('All details OK');
input($('query'),'welder');
$('title_only').checked=true;$('title_only').onchange();console.log('title',counts(),$('missed').textContent);
assert.equal(counts()[0],6);assert.equal(counts()[1],0);assert($('missed').textContent.includes('Training'));
$('see_more').click();assert.equal(qa('.job').length,2);
$('places').click();q('[data-area=mi]').click();$('apply_places').click();
assert.equal(counts()[0],9);
$('places').click();q('[data-area=all]').click();$('apply_places').click();$('title_only').checked=false;$('title_only').onchange();
$('hide_old').checked=true;$('hide_old').onchange();assert.equal(counts()[0],4);
$('hide_old').checked=false;$('hide_old').onchange();
$('method').click();assert.equal(qa('#about tr').length,7);q('#about button').click();
q('[data-ad=macomb]').click();
q('[data-tailor=macomb]').click();assert(q('#answer-teach'));assert(!q('#answer-cad'));
assert.equal(qa('#editor select').length,7);q('#editor [data-close]').click();
q('[data-fact=cert]').click();
assert(q('#editor[open]'));const cert=q('#answer-cert select');input(cert,'met');
console.log('changed answer',cert.value);
$('save_profile').click();
console.log('edited',counts());assert.equal(counts()[1],3);
$('switch').click();$('save_profile').click();assert.deepEqual(counts(),[12,0,12,0]);
$('edit').click();$('add_period').click();$('save_profile').click();assert($('error').textContent);
input(q('[data-prop=label]'),'MIG <b>text</b>');input(q('[data-prop=start]'),'2026-01');input(q('[data-prop=end]'),'2026-11');
input(q('[data-tag=weld]'),true);input($('complete'),true);$('save_profile').click();
assert($('history').textContent.includes('11 mo welding'));assert(!$('history').querySelector('li b b'));
console.log('Custom periods OK',counts());
console.log('PASS DOM rendering and events');
