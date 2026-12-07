'use strict';
const {onSchedule}=require('firebase-functions/v2/scheduler');
const {defineSecret}=require('firebase-functions/params');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {createHash}=require('node:crypto');
const {TZ,today,candidate,config}=require('./model');
initializeApp();
const db=getFirestore(),token=defineSecret('ARTIST_WHATSAPP_TOKEN');
const cfgRef=db.doc('automation_private/loyalty');
function usable(cfg){return /^v\d+\.\d+$/.test(cfg.graphVersion||'')&&/^\d+$/.test(cfg.phoneNumberId||'')&&typeof cfg.language==='string'&&['birthday','maintenance','inactive'].every(k=>/^[a-z0-9_]+$/.test(cfg.templates?.[k]||''))}
function permitted(cfg,c){return cfg.mode==='live'||(cfg.mode==='test'&&cfg.allowedNumbers.includes(c.to))}
function idFor(id){return createHash('sha256').update(id).digest('hex')}
exports.loyaltyDaily=onSchedule({schedule:'0 10 * * *',timeZone:TZ,region:'us-central1',secrets:[token],maxInstances:1,timeoutSeconds:300,retryCount:0},async()=>{
const now=today(),initial=config((await cfgRef.get()).data());const profiles=await db.collection('client_loyalty').where('consent','==',true).get();let eligible=0,sent=0,held=0;
for(const p of profiles.docs){
 const clientRef=db.doc('clients/'+p.id),query=db.collection('appointments').where('client','==',p.id);
 const [client,visits]=await Promise.all([clientRef.get(),query.get()]);
 const first=candidate(client.data(),p.data(),visits.docs.map(x=>x.data()),now);
 if(!first)continue;eligible++;
 if(initial.mode==='dry-run'||!usable(initial)||!permitted(initial,first)||sent+held>=initial.max)continue;
 const lock=db.doc('automation_locks/'+idFor(p.id)),job=db.doc('automation_deliveries/'+idFor(p.id+'|'+now)),daily=db.doc('automation_daily/'+now);
 const reserved=await db.runTransaction(async tx=>{
  const [cs,ps,vs,settings,ls,js,ds]=await Promise.all([tx.get(clientRef),tx.get(p.ref),tx.get(query),tx.get(cfgRef),tx.get(lock),tx.get(job),tx.get(daily)]);
  const cfg=config(settings.data()),c=candidate(cs.data(),ps.data(),vs.docs.map(x=>x.data()),now);
  if(!c||cfg.mode==='dry-run'||!usable(cfg)||!permitted(cfg,c)||ls.exists||js.exists||(ds.data()?.attempts||0)>=cfg.max)return null;
  tx.set(lock,{job:job.id,createdAt:FieldValue.serverTimestamp()});
  tx.set(job,{client:p.id,type:c.type,date:now,state:'reserved',createdAt:FieldValue.serverTimestamp()});
  tx.set(daily,{attempts:FieldValue.increment(1)},{merge:true});
  return {cfg,c};
 });
 if(!reserved)continue;
 held++;
 const {cfg,c}=reserved;
 // Recheck consent and stop switch immediately before network I/O.
 const [latestProfile,latestConfig]=await Promise.all([p.ref.get(),cfgRef.get()]);
 const current=config(latestConfig.data());
 if(latestProfile.data()?.consent!==true||latestProfile.data()?.lastContact!==p.data().lastContact||current.mode!==cfg.mode||!permitted(current,c)){
  await db.runTransaction(async tx=>{tx.update(job,{state:'aborted',updatedAt:FieldValue.serverTimestamp()});tx.delete(lock)});continue;
 }
 try{
  const response=await fetch('https://graph.facebook.com/'+cfg.graphVersion+'/'+cfg.phoneNumberId+'/messages',{method:'POST',headers:{Authorization:'Bearer '+token.value(),'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',to:c.to,type:'template',template:{name:cfg.templates[c.type],language:{code:cfg.language},components:[{type:'body',parameters:[{type:'text',text:c.first}]}]}}),signal:AbortSignal.timeout(15000)});
  const data=await response.json();
  if(!response.ok||!data.messages?.[0]?.id){
   // Never retry automatically; administrator reconciles ambiguous outcomes.
   await job.update({state:'review',httpStatus:response.status,updatedAt:FieldValue.serverTimestamp()});continue;
  }
  await db.runTransaction(async tx=>{const latest=await tx.get(p.ref);tx.update(job,{state:'accepted',messageId:data.messages[0].id,updatedAt:FieldValue.serverTimestamp()});if(latest.exists)tx.update(p.ref,{lastContact:now,updatedAt:FieldValue.serverTimestamp(),updatedBy:'automation'});tx.delete(lock)});
  sent++;held--;
 }catch(_){await job.update({state:'review',updatedAt:FieldValue.serverTimestamp()}).catch(()=>{});}
}
console.log('loyalty daily aggregate',{date:now,mode:initial.mode,eligible,accepted:sent,held});
});
