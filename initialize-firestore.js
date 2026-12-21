// Run locally after Firebase project creation: ADMIN_UID=... node scripts/initialize-firestore.js
// Keep service-account.json private and NEVER upload it to GitHub.
const admin=require('firebase-admin');
const keyPath=process.env.GOOGLE_APPLICATION_CREDENTIALS;
if(!keyPath)throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS to your private service-account JSON path.');
admin.initializeApp({credential:admin.credential.cert(require(require('path').resolve(keyPath)))});
const db=admin.firestore();
(async()=>{
 const uid=process.env.ADMIN_UID;if(!uid)throw new Error('Set ADMIN_UID to the Firebase Authentication admin user UID.');
 await db.doc(`admins/${uid}`).set({enabled:true,role:'superadmin',createdAt:admin.firestore.FieldValue.serverTimestamp()});
 await db.doc('publicSettings/free').set({questions:20,minutes:30,updatedAt:admin.firestore.FieldValue.serverTimestamp()});
 await db.doc('publicSettings/subscription').set({paymentLabel:'Orange Money',paymentNumber:'A_CONFIGURER',paymentInstructions:'Payez sur le numéro indiqué puis renseignez la référence de transaction. Ne communiquez jamais votre code PIN.',offers:[{id:'mensuel',name:'Premium 30 jours',price:1500,durationDays:30,questions:100,minutes:90}],updatedAt:admin.firestore.FieldValue.serverTimestamp()});
 console.log('Configuration initiale créée. Collection admins et paramètres prêts.');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
