# Cap Concours BF — GitHub Pages + Firebase

## Contenu
- `index.html` : application candidat originale, banque de questions et fonctions existantes conservées, accès code Premium et paramètres Firebase.
- `abonnement.html` : formulaire public de demande d'abonnement et instructions Orange Money configurables.
- `admin.html` : espace administrateur protégé par Firebase Authentication : limites gratuites, offre Premium, numéro Orange Money, traitement et validation des demandes.
- `firebase-config.js` : configuration publique Firebase à compléter.
- `firestore.rules` : règles Firestore proposées.
- `firebase.json`, `functions/` : fichiers Firebase CLI / fonction de santé optionnelle.

## 1. Créer Firebase
1. Ouvrir https://console.firebase.google.com/ et créer un projet.
2. Ajouter une application Web et copier la configuration dans `firebase-config.js`.
3. Activer Firestore Database (mode production) et publier `firestore.rules`.
4. Activer Authentication > Email/Password et créer votre compte administrateur.
5. Dans Firestore, créer la collection `admins`, document dont l'identifiant est l'UID de l'admin Firebase Auth, avec `enabled: true` (booléen).
6. Créer les documents initiaux : `publicSettings/free` : `{ "questions": 20, "minutes": 30 }` ; `publicSettings/subscription` : `{ "paymentLabel":"Orange Money", "paymentNumber":"VOTRE_NUMERO", "paymentInstructions":"Payez puis envoyez la demande.", "offers":[{"id":"mensuel","name":"Premium 30 jours","price":1500,"durationDays":30,"questions":100,"minutes":90}] }`.

## 2. Déployer sur GitHub Pages
1. Déposer tous les fichiers du dossier à la racine du dépôt GitHub (index.html doit rester à la racine).
2. Dans GitHub > Settings > Pages, choisir le déploiement depuis la branche principale et le dossier `/ (root)`.
3. Attendre la publication, puis ouvrir le site HTTPS.
4. Tester `abonnement.html` et `admin.html`.

## 3. Administrer
- Aller sur `admin.html`, se connecter avec l'email/mot de passe Firebase.
- Définir les limites gratuites et les offres Premium.
- Configurer le numéro/code de réception Orange Money et les consignes.
- Consulter les demandes : « Mettre en traitement », vérifier le paiement dans votre application/compte Orange Money, puis « Valider paiement + créer accès ».
- L'interface génère un code Premium unique et ouvre WhatsApp avec un message prérempli. Vérifier le numéro et envoyer le message.
- Le candidat saisit son code sur la page candidat. L'accès expire automatiquement à la date stockée.

## 4. Sécurité et limites à connaître
- Ne jamais demander ni stocker le code PIN ou code confidentiel Orange Money du client. Demander uniquement une référence de transaction / preuve de paiement.
- Firebase `apiKey` côté web est une clé d'identification du projet, pas une clé secrète d'administration. La sécurité repose sur Authentication et les règles Firestore.
- La collection `premiumAccess` permet `get` direct mais interdit `list`, pour permettre au candidat de vérifier son code secret. Utiliser des codes aléatoires longs et limiter les essais côté interface; pour une sécurité renforcée, remplacer la vérification publique par une Cloud Function callable avec limitation de débit.
- Les codes Premium servent de contrôle d'accès dans cette première intégration, mais le moteur historique de l'application n'est pas encore refactorisé en système de compte individuel complet. La protection des pages/contenus premium doit être appliquée au niveau des fonctions métier, pas seulement par masquage de l'interface.
- La demande d'abonnement est envoyée à Firestore; WhatsApp n'est pas envoyé automatiquement par un serveur. Après validation, l'admin ouvre WhatsApp avec le message et l'envoie manuellement.
- La banque de questions originale est conservée intégrée à `index.html`; l'administration de questions via Firestore et la synchronisation de la banque complète sont une phase distincte.

## 5. Vérification rapide
- `index.html` charge et affiche l'app historique.
- `abonnement.html` doit afficher l'offre et créer une demande Firestore.
- `admin.html` doit refuser les comptes non présents dans `admins` avec `enabled: true`.
- Tester une demande de bout en bout avec un paiement test, valider et vérifier le code Premium.
 

## Version de production — étape serveur sécurisée

Cette version remplace la validation de paiement et la création du code d'accès faites dans le navigateur par des Cloud Functions Firebase :
- `reviewSubscription` : réservée à un administrateur authentifié, gère « en traitement », « rejeté » et « validé »; génère le code et enregistre l'accès dans une transaction Firestore.
- `redeemPremiumCode` : vérifie le code côté serveur et retourne les paramètres d'accès sans exposer le document premium au public.
- Les règles Firestore bloquent la lecture/écriture directe de `premiumAccess`.

### Déploiement requis
1. Installer Firebase CLI (`npm install -g firebase-tools`), se connecter (`firebase login`) et sélectionner le projet (`firebase use --add`).
2. Dans `functions/`, exécuter `npm install`.
3. Déployer règles et fonctions : `firebase deploy --only firestore:rules,functions`.
4. Configurer `firebase-config.js` avec les valeurs de votre application Web Firebase.
5. Dans Firestore, créer `admins/{UID_FIREBASE_AUTH}` avec `enabled: true`. L'UID doit être celui du compte créé dans Authentication.
6. Déployer les fichiers web sur le dépôt GitHub Pages.
7. Avant ouverture au public, relier les boutons d'administration « traiter/rejeter/valider » à la fonction `reviewSubscription` et le formulaire de code candidat à `redeemPremiumCode`. La version web actuelle doit être raccordée à ces fonctions pour bénéficier des protections serveur; ne pas considérer les règles seules comme une intégration terminée.

### Paiement Orange Money et sécurité
- La vérification du transfert Orange Money reste manuelle par l'administrateur.
- Ne jamais demander, collecter, stocker ou transmettre le PIN/code confidentiel Orange Money. Demander une référence de transaction, puis vérifier la réception dans l'application/compte marchand.
- WhatsApp est ouvert avec un message prérempli; l'envoi final reste effectué manuellement par l'administrateur.
- Les paramètres Firebase web (apiKey, authDomain, projectId…) sont des identifiants publics d'application; les règles Firestore et les fonctions serveur assurent la sécurité.
- Firebase App Check, quota/anti-spam des demandes et intégration serveur du contrôle de code sont à activer/tester avant lancement commercial.

**Important :** ce dossier inclut les fonctions serveur sécurisées, mais nécessite la configuration de votre projet Firebase et le raccordement des actions UI indiqués ci-dessus. Sans vos identifiants Firebase et un déploiement réel, aucun ZIP ne peut être présenté comme déjà mis en production ou testé en ligne.

## Configuration automatisée (mise à jour sécurité)
Les paramètres et le compte administrateur peuvent être initialisés par script au lieu de créer manuellement les collections.

1. Dans Firebase Console, activez Authentication > Email/Password et créez le compte admin. Copiez son UID.
2. Créez une clé de compte de service Firebase (Paramètres du projet > Comptes de service). Téléchargez-la localement sous `service-account.json`. **Ne la déposez jamais sur GitHub.**
3. Sur votre ordinateur, installez Node.js 20+, Firebase CLI et les dépendances du script :
   - `npm install firebase-admin`
   - `GOOGLE_APPLICATION_CREDENTIALS=/chemin/service-account.json ADMIN_UID=UID_ADMIN node scripts/initialize-firestore.js`
   - Sous Windows PowerShell : `$env:GOOGLE_APPLICATION_CREDENTIALS="C:\\chemin\\service-account.json"; $env:ADMIN_UID="UID_ADMIN"; node scripts/initialize-firestore.js`
4. Configurez `firebase-config.js` avec les informations de l'application Web Firebase. Ces paramètres sont publics; ne mettez aucune clé de compte de service ni secret dedans.
5. Dans le dossier du projet, installez Firebase CLI, connectez-vous (`firebase login`), sélectionnez le projet (`firebase use --add`), puis déployez : `firebase deploy --only firestore:rules,functions`.
6. Déposez le site statique à la racine du dépôt GitHub Pages. Gardez `functions/`, scripts de déploiement et clés privées hors du site publié si possible; ne publiez jamais de fichier de compte de service.
7. Vérifiez le numéro de paiement, l'offre et les limites dans `admin.html`.

### Modèle de sécurité
- La demande d'abonnement passe par la Cloud Function `submitSubscription`; le serveur récupère prix, durée et limites depuis l'offre Firestore afin d'empêcher la modification du tarif par le navigateur.
- La validation manuelle appelle `reviewSubscription`. La création du code premium est serveur uniquement et les écritures client directes dans `premiumAccess` sont interdites.
- `redeemPremiumCode` vérifie un code auprès du serveur.
- Le PIN Orange Money n'est jamais demandé. Seule une référence de transaction peut être saisie.

### Limite à valider avant lancement public
Le système d'abonnement, le workflow de validation et les fonctions serveur doivent être déployés puis testés sur votre propre projet Firebase. L'application QCM d'origine reste dans `index.html`; son verrouillage premium complet et la synchronisation de sa banque de questions doivent être raccordés et testés dans le moteur candidat avant de vendre un accès premium. Ne présentez pas la sécurité Premium comme complète tant que ce test n'est pas réalisé.
