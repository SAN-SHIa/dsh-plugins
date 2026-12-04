// Run with ego-browser nodejs. Match the installed StateDot DOM: ongoing is svg;
// done/warning/idle are spans with inline dimensions, not SVGs.
import assert from 'node:assert/strict';
import {createFeature} from '../src/features/completed-sessions.js';
let C;
createFeature(() => ({createElement: (_, p, css) => css})).apply({slots:{inject:(_,f)=>f(),register:(_,c)=>{C=c;}}});
const task=await taskSpace('Completion span regression');console.log({space:task.spaceId});
const page=task.page('p1');await page.goto('about:blank');
const result=await page.evaluate(css=>{
 document.body.innerHTML='<style>.JoiKIa_slot{display:inline-flex;width:16px;height:20px;align-items:center;justify-content:center}[data-state]{display:inline-block;color:blue;background:currentColor;width:6px;height:6px}</style><style>'+css+'</style><div class="kB3qhq_root"><div role="treeitem" data-row-key="session:a"><span class="JoiKIa_slot"><span id="done" data-state="done" style="width:10px;height:10px" aria-hidden="true"></span><span style="position:absolute;clip:rect(0,0,0,0)">Completed</span></span></div><div role="treeitem" data-row-key="session:b"><span class="JoiKIa_slot"><svg id="running" data-state="ongoing"></svg></span></div><div role="treeitem" data-row-key="session:c"><span class="JoiKIa_slot"><span id="warning" data-state="warning"></span></span></div><div role="treeitem" data-row-key="session:d"><span class="JoiKIa_slot"><span><span id="remote" data-state="done"></span></span></span></div></div>';
 const get=id=>{const c=getComputedStyle(document.getElementById(id));return {width:c.width,height:c.height,color:c.color,background:c.backgroundColor};};
 const light=get('done');document.body.setAttribute('data-ds-dark-theme','');const dark=get('done');
 return {light,dark,running:get('running'),warning:get('warning'),remote:get('remote')};
},C());
assert.deepEqual(result.light,{width:'9px',height:'9px',color:'rgb(198, 90, 0)',background:'rgb(198, 90, 0)'});
assert.deepEqual(result.dark,{width:'9px',height:'9px',color:'rgb(255, 173, 77)',background:'rgb(255, 173, 77)'});
for(const key of ['running','warning','remote'])assert.equal(result[key].width,'6px');
console.log(result);
// Finish this space separately after reviewing the results.
