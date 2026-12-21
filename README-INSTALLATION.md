# Cap Concours BF — fichiers nécessaires

## Contenu
- `index.html` : portail HTML unique (candidat, abonnement et administration intégrés).
- `firestore.rules` : règles d'accès Firestore.
- `firebase.json` : configuration Firebase Hosting / Firestore / Functions.
- `functions/` : fonctions serveur pour premier administrateur, demandes Premium et validation.
- `functions/package.json` : dépendances Cloud Functions.

## Mise en service
Prérequis : Node.js 20+, npm, Firebase CLI et accès au projet `capconcours-ecadd`.
1. Dans Firebase Console, activer Authentication > Email/Password.
2. Créer la base Firestore en mode production.
3. Sur votre ordinateur, installer Firebase CLI : `npm install -g firebase-tools`.
4. Extraire ce dossier, puis `cd cap-concours-bf-fichiers-necessaires`.
5. Se connecter : `firebase login` puis `firebase use capconcours-ecadd`.
6. Définir un code de première installation confidentiel : `firebase functions:secrets:set INSTALLATION_CODE`.
7. Déployer les fonctions et règles : `firebase deploy --only functions,firestore:rules`.
8. Déployer le site : `firebase deploy --only hosting` (ou publier `index.html` seul sur GitHub Pages; les fonctions/règles doivent toujours être déployées sur Firebase).
9. Ouvrir le site avec `?setup` ajouté à l'URL pour créer le premier compte administrateur. Saisir le code secret défini à l'étape 6. Le bootstrap est limité au premier admin.
10. Dans l'espace admin, configurer le numéro Orange Money, instructions et offre. Les candidats peuvent ensuite envoyer leur demande.
11. L'admin vérifie manuellement le paiement puis valide la demande. La fonction génère un code Premium; transmettre ce code au candidat via WhatsApp.

## Important
- Ne jamais demander ni stocker le code PIN Orange Money ou un OTP confidentiel. Le formulaire ne doit recevoir que la référence de transaction et éventuellement une preuve non secrète.
- Le HTML contient la configuration Web Firebase (clé API Web publique à restreindre dans Google Cloud aux domaines autorisés). Les secrets et validations sensibles restent côté Cloud Functions.
- Firebase Cloud Functions nécessite généralement le plan Blaze (facturation à l'usage). Configurez des alertes de budget.
- Le portail fourni est un HTML autonome qui embarque les pages candidate/admin/abonnement dans son iframe `srcdoc`. Il utilise Firebase depuis le navigateur.
- La vérification Premium dans le HTML lit directement `premiumAccess/{code}`. Les règles actuelles permettent cette lecture pour le parcours présent; une amélioration de sécurité consiste à remplacer cette lecture publique par une callable qui valide le code et ne retourne que les données nécessaires.
- Le site d'origine contient une banque QCM intégrée. Vérifiez les questions et testez les parcours sur un environnement Firebase de test avant publication.
- Ce paquet n'est pas déclaré déployé ni testé en production. Après installation, réaliser des tests Auth, demande, statut, génération code, expiration et permissions.
