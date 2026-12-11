import assert from 'node:assert/strict';
import test from 'node:test';
import {readSidebarExpanded, writeSidebarExpanded} from '../src/features/sidebar-preferences.js';
test('expansion survives a fresh module instance and sections remain independent', async () => {
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage'); const values=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}});
  try {
    assert.equal(readSidebarExpanded('pinned'),true);
    writeSidebarExpanded('pinned',false);
    const fresh=await import('../src/features/sidebar-preferences.js?restart');
    assert.equal(fresh.readSidebarExpanded('pinned'),false);
    assert.equal(fresh.readSidebarExpanded('workspace'),true);
    fresh.writeSidebarExpanded('pinned',true); assert.equal(readSidebarExpanded('pinned'),true);
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('denied');}});
    assert.equal(readSidebarExpanded('pinned'),true); assert.doesNotThrow(()=>writeSidebarExpanded('pinned',false));
  } finally {if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;}
});
