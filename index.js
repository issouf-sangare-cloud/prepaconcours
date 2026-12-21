const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const crypto = require('crypto');
admin.initializeApp();
const db = admin.firestore();
const INSTALLATION_CODE = defineSecret('INSTALLATION_CODE');

async function requireAdmin(uid) {
  if (!uid) throw new HttpsError('unauthenticated', 'Connexion requise.');
  const s = await db.doc(`admins/${uid}`).get();
  if (!s.exists || s.data().enabled !== true) throw new HttpsError('permission-denied', 'Administrateur uniquement.');
}
exports.bootstrapFirstAdmin = onCall({secrets:[INSTALLATION_CODE], region:'europe-west1'}, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated','Connectez-vous d’abord.');
  const {code,name} = req.data || {};
  if (!code || code !== INSTALLATION_CODE.value()) throw new HttpsError('permission-denied','Code d’installation invalide.');
  const admins = await db.collection('admins').limit(1).get();
  if (!admins.empty) throw new HttpsError('failed-precondition','Le premier administrateur existe déjà.');
  await db.doc(`admins/${req.auth.uid}`).set({enabled:true,role:'superadmin',name:String(name||'Administrateur'),createdAt:new Date().toISOString()});
  await db.doc('publicSettings/free').set({questions:20,minutes:30},{merge:true});
  await db.doc('publicSettings/subscription').set({paymentLabel:'Orange Money',paymentNumber:'',paymentInstructions:'Configurez les instructions de paiement depuis l’administration.',offers:[{id:'premium-30',name:'Premium 30 jours',price:3000,days:30,questions:50,minutes:60}]},{merge:true});
  return {ok:true};
});
exports.submitSubscription = onCall({region:'europe-west1'}, async (req) => {
  const d=req.data||{}, fullName=String(d.fullName||'').trim(), phone=String(d.phone||'').trim(), transactionReference=String(d.transactionReference||'').trim(), offerId=String(d.offerId||'');
  if(fullName.length<3||phone.length<8||!offerId||transactionReference.length<3) throw new HttpsError('invalid-argument','Informations de demande incomplètes.');
  const settings=(await db.doc('publicSettings/subscription').get()).data();
  const offer=(settings?.offers||[]).find(x=>x.id===offerId);
  if(!offer) throw new HttpsError('not-found','Offre inconnue ou désactivée.');
  const ref=await db.collection('subscriptionRequests').add({fullName,phone,offerId,offerName:offer.name,amount:Number(offer.price),days:Number(offer.days),questions:Number(offer.questions),minutes:Number(offer.minutes),transactionReference,status:'pending',createdAt:new Date().toISOString()});
  return {ok:true,requestId:ref.id};
});
exports.reviewSubscription = onCall({region:'europe-west1'}, async (req) => {
  await requireAdmin(req.auth?.uid);
  const {requestId,action}=req.data||{};
  if(!requestId||!['processing','rejected','approved'].includes(action)) throw new HttpsError('invalid-argument','Action invalide.');
  const ref=db.doc(`subscriptionRequests/${requestId}`);
  return db.runTransaction(async tx=>{
    const snap=await tx.get(ref); if(!snap.exists) throw new HttpsError('not-found','Demande introuvable.');
    const r=snap.data();
    if(action!=='approved'){tx.update(ref,{status:action,reviewedAt:new Date().toISOString(),reviewedBy:req.auth.uid});return {ok:true,status:action};}
    const code='CCBF-'+crypto.randomBytes(8).toString('hex').toUpperCase();
    const expiresAt=new Date(Date.now()+Math.max(1,Number(r.days||30))*86400000).toISOString();
    tx.set(db.doc(`premiumAccess/${code}`),{active:true,expiresAt,questions:Number(r.questions||50),minutes:Number(r.minutes||60),fullName:r.fullName,phone:r.phone,requestId,createdAt:new Date().toISOString()});
    tx.update(ref,{status:'approved',accessCode:code,expiresAt,reviewedAt:new Date().toISOString(),reviewedBy:req.auth.uid});
    return {ok:true,status:'approved',accessCode:code,phone:r.phone,fullName:r.fullName,expiresAt};
  });
});
