import test from 'node:test';
import assert from 'node:assert/strict';
import {AccountController} from '../src/account-controller.js';
import {accountScreen} from '../src/account-ui.js';
test('account initialization refreshes an open account page without interrupting another view',async()=>{
 const previous=globalThis.window;globalThis.window={addEventListener(){}};
 try{
  for(const view of ['account','round']){
   let renders=0,finish;
   const controller=new AccountController({getView:()=>view,render:()=>renders++,getState:()=>({}),applyState(){},setView(){},persist(){}});
   controller.service.init=()=>new Promise(resolve=>{finish=resolve;});
   const started=controller.init();assert.equal(controller.initializing,true);finish(false);await started;
   assert.equal(controller.initializing,false);assert.equal(renders,view==='account'?1:0);
  }
  assert.match(accountScreen({enabled:false,initializing:true}),/Getting sign-in ready/);
  assert.doesNotMatch(accountScreen({enabled:false,initializing:true}),/<form/);
 }finally{globalThis.window=previous;}
});
