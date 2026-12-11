import assert from 'node:assert/strict';
import test from 'node:test';
import {createFeature} from '../src/features/workspace-recency.js';
function setup(items, byId, view = {orderBy:'updated', groupBy:'workspace'}) {
  const state = {items, archivedSessionIds:[]};
  const React = {useMemo: fn => fn(), createElement: (type, props) => ({type, props})};
  const original = {component: function Browser() {}, store:{}, inject:()=>({}), children:{child:{kind:'list',scope:'root'}}, options:{name:'sidebar.workspaces'}};
  let cleanup; const Browser = original.component;
  const plugin = createFeature(() => React);
  plugin.apply({slots:{inject: (_key, install) => {cleanup=install();}, entriesOfSlot:()=>[original]}});
  const props = {useStore: select=>select(view), useWorkspaces:select=>select(state), useSessions:select=>select({byId})};
  const wrapper = original.component;
  const result = () => wrapper(props).props.useWorkspaces(s=>s.items);
  return {state, view, result, original, Browser, cleanup, wrapper, props};
}
const w = (id,path,sessionIds=[]) => ({workspaceId:id,path,sessionIds});
test('projects folders by newest real visible session, with stable ties and empty folders last', () => {
  const items = [w('a','/a',['a','blank']),w('empty','/empty'),w('b','/b',['b','child']),w('tie','/tie',['tie'])];
  const byId = {a:{updatedAt:10},b:{updatedAt:20},tie:{updatedAt:20},blank:{updatedAt:100,blank:true},child:{updatedAt:200,origin:'subagent'}};
  const s=setup(items,byId);
  assert.deepEqual(s.result().map(x=>x.workspaceId),['b','tie','a','empty']);
  assert.deepEqual(items.map(x=>x.workspaceId),['a','empty','b','tie']);
  byId.a={updatedAt:30};
  assert.equal(s.result()[0],items[0]);
  s.view.orderBy='manual'; assert.equal(s.result(),items);
  s.view.orderBy='updated'; s.view.groupBy='flat'; assert.equal(s.result(),items);
});
test('archive filters affect folder activity and missing or invalid summaries do not break ordering', () => {
  const items=[w('a','/a',['a','missing','bad']),w('b','/b',['b'])];
  const s=setup(items,{a:{updatedAt:10},b:{updatedAt:20},bad:{updatedAt:NaN}});
  s.state.archivedSessionIds=['b'];
  assert.equal(s.result()[0],items[0]);
  s.view.archivedFilter='show'; assert.equal(s.result()[0],items[1]);
  s.view.archivedFilter='only'; assert.equal(s.result()[0],items[1]);
});
test('tree parents inherit descendant activity without confusing similarly named paths', () => {
  const items=[w('other','/other',['o']),w('parent','/project'),w('child','/project/sub',['s']),w('similar','/project-two',['t'])];
  const s=setup(items,{o:{updatedAt:15},s:{updatedAt:20},t:{updatedAt:10}},{orderBy:'updated',groupBy:'workspace-tree'});
  assert.deepEqual(s.result().map(x=>x.workspaceId),['parent','child','other','similar']);
});
test('session metadata updates retain sorted array identity until project order changes', () => {
  const items=[w('a','/a',['a']),w('b','/b',['b'])];
  const s=setup(items,{a:{updatedAt:10},b:{updatedAt:20}});
  let select;
  s.wrapper({...s.props,useSessions:fn=>{select=fn;return fn({byId:{a:{updatedAt:10},b:{updatedAt:20}}});}});
  const first=select({byId:{a:{updatedAt:10},b:{updatedAt:20}}});
  assert.equal(select({byId:{a:{updatedAt:11,title:'changed'},b:{updatedAt:21}}}),first);
  assert.equal(select({byId:{a:{updatedAt:30},b:{updatedAt:21}}})[0],items[0]);
});
test('adapts original entry without redeclaring children and restores it on disposal', () => {
  const s=setup([],{});
  assert.equal(s.wrapper(s.props).type,s.Browser);
  assert.equal(s.original.component,s.wrapper);
  s.cleanup(); assert.equal(s.original.component,s.Browser);
});
