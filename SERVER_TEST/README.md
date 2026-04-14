# SERVER_TEST - Guide d'Installation & Tests

## 📋 Résumé

Ce répertoire contient un **serveur Node.js de test** qui reproduit exactement le comportement du **ESP8266** pour validation PC avant déploiement embarqué.

**Architecture** :
- `rtc.js` - Gestionnaire RTC virtuel (sync temps, calcul temps courant)  
- `storage.js` - Persistence en JSON (emulation SPIFFS)  
- `scheduler.js` - Moteur de planification (logique d'activation relais)  
- `server.js` - API REST Express (10 endpoints)  
- `public/index.html` - Interface Web responsive  
- `tests/` - Suite de tests Jest (validation complète)  

**Objectif** : Valider **100% de la logique** sur PC avant porting sur ESP8266.

---

## 🚀 Démarrage Rapide

### 1. **Pré-requis : Installer Node.js**

**Windows**:
1. Télécharger : https://nodejs.org (version **LTS**)
2. Lancer l'installeur, accepter les defaults
3. Redémarrer PowerShell
4. Vérifier :
```powershell
node --version  # v16.x ou supérieur
npm --version   # 7.x ou supérieur
```

### 2. **Installer les dépendances**

```bash
cd SERVER_TEST
npm install
```

Cela va télécharger :
- `express` - Framework web
- `compression` - Gzip des réponses
- `cors` - Cross-origin requests
- `jest` - Framework de test
- `supertest` - Testing HTTP (intégration)

Expected output: `added XX packages` (aucune erreur)

### 3. **Lancer le serveur**

```bash
npm start
```

Expected output:
```
Server listening on port 3000
Press Ctrl+C to stop
```

Accéder à : **http://localhost:3000**

### 4. **Lancer les tests**

Dans **un autre terminal** :
```bash
cd SERVER_TEST
npm test
```

Expected output: `Tests:  28 passed, 28 total` (ou similaire)

---

## 📝 Structure des Fichiers

```
SERVER_TEST/
├── package.json              ← Dépendances npm
├── server.js                 ← Serveur Express (10 endpoints)
├── rtc.js                    ← RTC Manager
├── storage.js                ← Storage Manager
├── scheduler.js              ← Scheduler Engine
├── public/
│   └── index.html            ← Interface Web
├── tests/
│   ├── rtc.test.js          ← Tests RTC
│   ├── scheduler.test.js     ← Tests Scheduler
│   ├── storage.test.js       ← Tests Storage
│   └── api.test.js          ← Tests API (intégration)
└── data/                     ← Données persistentes
    ├── config.json           ← Configuration (créé auto)
    └── logs.json             ← Historique (créé auto)
```

---

## 🧪 Tests Jest

### Exécuter tous les tests

```bash
npm test
```

### Exécuter un seul fichier

```bash
npm test -- tests/scheduler.test.js
```

### Mode watch (re-run à chaque file change)

```bash
npm test -- --watch
```

### Voir la couverture de code

```bash
npm test -- --coverage
```

### Test suites et cas de test

#### ✅ `rtc.test.js` (8 tests)
- Sync temps depuis navigateur
- Calcul temps courant (avec progression)
- Format d'affichage
- Gestion minuit/jour suivant
- Offset timezone

#### ✅ `scheduler.test.js` (15 tests)
- Matching horaire exact (08:00 = ON)
- Jour de semaine (lundi=1, dimanche=0)
- Franchissement minuit (22:00-06:00)
- Multiples plannings par relais (OR logic)
- Hysteresis 60sec (anti-flapping)
- Logs d'état

#### ✅ `storage.test.js` (13 tests)
- Persistance JSON
- CRUD schedules
- Historique logs (max 100)
- Corruption gracieuse (fallback default)
- Multi-relais

#### ✅ `api.test.js` (14 tests d'intégration)
- GET /api/config
- POST /api/time (sync)
- GET /api/time
- GET /api/relay/:id/status
- POST /api/relay/:id/set
- POST /api/relay/:id/schedule (ajout)
- PUT /api/relay/:id/schedule/:id (update)
- DELETE /api/relay/:id/schedule/:id
- GET /api/logs
- GET / (index.html)
- Workflow complet (planification → activation)

---

## 🎯 Guide de Test Manuel (Phase 2)

Après `npm start`, ouvrir http://localhost:3000

### Test 1 : Affichage & Time Sync

1. **Dashboard** tab → 4 relais devraient apparaître
2. En haut à droite → "Current Time" doit afficher l'heure du PC
3. **Settings** tab → "Set Current Date & Time"
4. Changer l'heure à `2026-04-12 09:00:00`
5. Cliquer **"Synchronize Time"**
6. Retour **Dashboard** → L'heure doit avoir changé

✅ **Succès** : Heure synchronisée, aucune erreur console (F12)

### Test 2 : Commande Manuelle de Relais

1. **Dashboard** → Relay 0 (GPIO12)
2. Cliquer **ON** → Le relais passe au vert (LED indicator)
3. Cliquer **OFF** → Le relais passe au rouge
4. Rafraîchir la page (F5) → L'état devrait être sauvegardé

✅ **Succès** : État persiste, commande immédiate

### Test 3 : Planification Horaire

**Pré-requis** : L'heure est à `09:00` (du Test 1)

1. **Schedules** tab → "Relay 0 (GPIO12)"
2. Sous les inputs :
   - Start: `08:00`
   - End: `15:00`
   - Cliquer **Add**
3. ✅ Le planning devrait apparaître dans la liste

**Vérification** : À 09:00, le relais devrait être **ON** automatiquement
- **Dashboard** → Relay 0 doit être vert
- **Logs** tab → Une entrée "Relay 0: ON (schedule)" doit apparaître

### Test 4 : Franchissement d'Horaire

1. Si le relais est ON (planification active), aller à **Settings**
2. Changer l'heure à `16:00` (après la fin 15:00)
3. Cliquer **Synchronize Time**
4. **Dashboard** → Relay 0 devrait passer au rouge (OFF)
5. **Logs** → Nouvelle entrée de changement d'état

✅ **Succès** : Logique de désactivation fonctionne

### Test 5 : Multiples Plannings

1. **Schedules** → Ajouter un 2ème planning pour Relay 0
   - Start: `14:00`
   - End: `18:00`
2. Maintenant Relay 0 a 2 plannings : `08:00-15:00` et `14:00-18:00`
3. Définir l'heure à `14:30`
4. Relais doit rester ON (dans la plage des 2 plannings)
5. Définir l'heure à `16:00` (dans le 2ème, pas dans le 1er)
6. Relais doit rester ON ✅ (logique OR)

### Test 6 : Édition et Suppression

1. **Schedules** → Cliquer **Delete** sur un planning
2. Vérifier qu'il disparaît
3. Le relais doit s'éteindre si plus de planning ne le couvre

✅ **Succès** : CRUD complet fonctionnel

### Test 7 : Persistence après Redémarrage

1. **Schedules** → Ajouter un planning pour Relay 1
2. Arrêter le serveur (`Ctrl+C`)
3. Redémarrer : `npm start`
4. Aller à **Schedules** → Vérifier que le planning est toujours là

✅ **Succès** : Les schedules survivent au redémarrage

### Test 8 : Historique (Logs)

1. **Logs** tab → Tableau avec timestamps
2. Devrait contenir toutes les activations/désactivations
3. Cliquer **"Clear Logs"** → Tous les logs doivent disparaître

✅ **Succès** : Tracking complet des événements

---

## 🔍 Validation des 10 API Endpoints

Les tests Jest valident dejà ces endpoints. Pour tester **manuellement** :

### 1. GET /api/config
```bash
curl -s http://localhost:3000/api/config | jq
```
**Attendu** : JSON avec 4 relais + schedules

### 2. POST /api/time
```bash
curl -X POST http://localhost:3000/api/time \
  -H "Content-Type: application/json" \
  -d '{"timestamp": 1744598400}'  # 2026-04-12 10:00:00 UTC
```

### 3. GET /api/time
```bash
curl -s http://localhost:3000/api/time | jq
```

### 4. GET /api/relay/0/status
```bash
curl -s http://localhost:3000/api/relay/0/status | jq
```

### 5-10. Voir le test de workflow complet dans `api.test.js`

---

## ⚠️ Dépannage

### ❌ "npm: not found"
→ Node.js n'est pas installé ou Powershell n'a pas été redémarré après installation

### ❌ "Port 3000 already in use"
→ Un autre processus occupe le port:
```bash
netstat -ano | findstr :3000  # Trouver le PID
taskkill /PID XXXX /F         # Terminer le processus
```

### ❌ Les tests échouent
→ Lire le message d'erreur, il indique le test qui a échoué
→ Vérifier que `data/` est accessible en écriture
→ Nettoyer : `rm -Force data/*` puis `npm test`

### ❌ "Cannot find module 'express'"
→ `npm install` n'a pas terminé correctement
→ Effacer `node_modules/` et relancer `npm install`

### ❌ Interface Web affiche "Loading..." indéfiniment
→ Ouvrir la console du navigateur (F12 → Console)
→ Chercher des erreurs réseau (les logs affichent l'erreur)
→ Vérifier que le serveur est en train de tourner

---

## 📊 Critères de Succès - Phase 2 (PC)

| Critère | Test | Statu |
|---------|------|-------|
| Tous les tests Jest passent | `npm test` | ✅ |
| Interface Web charge | http://localhost:3000 | ✅ |
| 4 relais affichés | Dashboard | ✅ |
| Sync temps fonctionne | Settings → Synchronize | ✅ |
| Commande manuelle works | Dashboard → ON/OFF | ✅ |
| Planification horaire | Schedules → Add → Verification | ✅ |
| Franchissement actif/inactif | Time change + relais response | ✅ |
| Persistence config | Redémarrage serveur | ✅ |
| Logs enregistrés | Logs tab | ✅ |
| API endpoints valides | curl ou supertest | ✅ |

---

## 🔄 Prochaines Étapes (Phase 3 - ESP8266)

Une fois **tous les tests PC réussis** :

1. **Porting des modules Node.js en C++** :
   - `rtc.js` → DS3231 driver (RTClib)
   - `storage.js` → SPIFFS JSON
   - `scheduler.js` → Logique identique (pas de changements)
   - `server.js` → ESP8266WebServer

2. **Assemblage matériel** :
   - DS3231 I2C (GPIO4=SDA, GPIO5=SCL)
   - 4 relais sur GPIO12-15
   - Test avec le même firmware

3. **Validation** :
   - Accéder à http://192.168.4.1 (WiFi AP)
   - Tester les mêmes planifications
   - Vérifier la persistence (redémarrage avec batterie RTC)

---

## 📚 Documentation Additionnelle

- [IMPLEMENTATION_PLAN.md](../IMPLEMENTATION_PLAN.md) - Roadmap complet
- [SPECS.md](../SPECS.md) - Spécifications détaillées  
- [../docs/IA/](../docs/IA/) - Context IA pour développement

---

**Bon test! 🚀**

Questions? Lire les fichiers source (bien commentés) ou consulter la section dépannage.
