# Relay Module - GitHub Copilot Instructions

**Contexte partagé du projet pour synchronisation multi-PC via Git**

---

## 📋 Vue d'Ensemble du Projet

**Relay Control** - Module WiFi contacteur programmable avec planifications horaires

- **Plateforme hardware** : ESP8266 NodeMCU
- **Statut Phase 1** : ✅ Développement PC (Node.js) complété  
- **Statut Phase 2** : 🛠️ Interface mobile & UX en cours
- **Statut Phase 3** : ⏳ Portage ESP8266 prévu

---

## 🏗️ Architecture

### Programme PC (Node.js - Développement)
```
SERVER_TEST/
├── server.js              → Express app, endpoints REST
├── rtc.js                 → RTCManager (in-memory time)
├── storage.js             → StorageManager (JSON file-based)
├── scheduler.js           → SchedulerEngine (logique planification)
├── public/
│   ├── index.html         → UI mobile responsive (850+ lignes)
│   ├── css/style.css      → Design mobile-first (950+ lignes)
│   └── js/app.js          → Logique app (600+ lignes)
├── tests/
│   ├── api.test.js        → 14 tests intégration
│   ├── rtc.test.js        → 8 tests unitaires
│   ├── scheduler.test.js  → 15 tests unitaires
│   └── storage.test.js    → 13 tests unitaires
```

### Programme ESP8266 (C++ - Portage Phase 3)
```
src/
├── main.cpp               → Point d'entrée
├── rtc_manager.h/cpp      → DS3231 I2C RTC
├── storage_manager.h/cpp  → SPIFFS JSON persistence
├── scheduler_engine.h/cpp → Logique planification
├── web_api.h/cpp          → Endpoints REST
└── web_ui.h/cpp           → UI HTML embarquée
```

---

## 🔌 Hardware

| Composant | Spec | GPIO |
|-----------|------|------|
| **ESP8266** | NodeMCUv2 / ESP-12F | - |
| **RTC** | DS3231 I2C | SDA=GPIO4(D2), SCL=GPIO5(D1) |
| **Relais 1-4** | 5V relay modules | GPIO12(D6), GPIO13(D7), GPIO14(D5), GPIO15(D8) |
| **LED Status** | - | GPIO2(D4) |

---

## 📡 API REST

### Endpoints Disponibles (10 total)

**Relais**
- `GET /api/relays/status` - État de tous les relais
- `POST /api/relay/{id}/toggle` - Toggle relay ON/OFF
- `GET /api/relay/{id}/state` - État d'un relay

**Planifications**
- `GET /api/relay/{id}/schedules` - Lister schedules
- `POST /api/relay/{id}/schedules` - Ajouter schedule
- `PUT /api/relay/{id}/schedules/{id}` - Éditer schedule
- `DELETE /api/relay/{id}/schedules/{id}` - Supprimer schedule

**Système**
- `GET /api/time` - Heure actuelle
- `POST /api/time` - Synchroniser temps
- `GET /api/logs?limit=N` - Historique événements

---

## 📊 Modèle de Données

### Configuration `/config.json`
```javascript
{
  "device": {
    "name": "RelayControl",
    "version": "1.0.0",
    "timezone": 0  // offset horaire
  },
  "time": {
    "syncedAt": 1744428000,
    "bootTime": 0
  },
  "relays": [
    {
      "id": 0,
      "pin": 12,
      "name": "Relay 1",
      "enabled": true,
      "manualState": 0,  // 0=OFF, 1=ON
      "schedules": [
        {
          "scheduleId": 0,
          "startTime": "08:00",
          "endTime": "15:00",
          "daysOfWeek": [1,2,3,4,5],  // 0=Dim..6=Sam
          "enabled": true
        }
      ]
    },
    // ... Relay 2, 3, 4
  ]
}
```

### Événement Log
```javascript
{
  "timestamp": 1744428000,
  "relayId": 0,              // 0-3
  "action": "ON" | "OFF",
  "source": "manual" | "scheduler",
  "duration": 3600           // optionnel, secondes
}
```

---

## 🎨 Interface Utilisateur

### Navigation Mobile (Drawer Menu)
1. **🏠 Tableau de Bord** → Grille 4 relais, état time, status connexion
2. **⏱️ Planifications** → Accordéons relais, CRUD schedules
3. **📋 Historique** → Logs filtrable par relais, stats jour
4. **⚙️ Paramètres** → Device info, sync time, config relais

### Interactions Clés
- **Toggle relay** → 1 tap sur carte relais
- **Ajouter schedule** → Bouton "+" → Modal time-picker + jours select
- **Tous éteindre** → Bouton danger (action rapide)
- **Filtrer historique** → Dropdown par relay

### Stack Tech
- **HTML5** + **CSS3** (mobile-first, Flexbox/Grid)
- **Vanilla JS** (ES2020+) - Pas de framework lourd
- **Responsive** : 320px (mobile) → 1024px+ (desktop)
- **Animations** : Fade, slide, pulse (fluides)

---

## 🔄 Flux de Planification

**Logique du scheduler engine** (`scheduler.js`)

1. **Appel périodique** depuis Node.js (chaque minute)
2. **Comparaison** heure actuelle vs schedules activés
3. **Filtrage** : heure dans range + jour de semaine match
4. **Évaluation** logique OR multi-schedules (si 1+ active → ON)
5. **Hysteresis** : 1 minute délai pour éviter oscillations
6. **Exécution** : changement état relay + log événement

**Pseudo-code**
```javascript
relays.forEach(relay => {
  const activeSchedules = relay.schedules.filter(s =>
    s.enabled &&
    isTimeInRange(now, s.startTime, s.endTime) &&
    s.daysOfWeek.includes(now.getDay())
  );
  
  const shouldBeOn = activeSchedules.length > 0;
  if (shouldBeOn !== relay.currentState) {
    setRelayState(relay.id, shouldBeOn);
    logEvent(relay.id, shouldBeOn ? 'ON' : 'OFF', 'scheduler');
  }
});
```

---

## 🧪 Testing

### Phase 1 - Tests Existants (✅ 50+ tests)
- **Jest** + **Supertest** pour API
- **Coverage** : Tous modules + endpoints
- **Lancer** : `npm test`
- **Manuel** : 8 procédures dans `README.md`

### Phase 2 - Tests UI (À ajouter)
- Interactions modals (ouverture, validation)
- Toggle relay → vérification LED couleur change
- Filtre historique → résultats corrects

---

## 📝 Conventions & Normes

### Nommage
- **Relais** : 0-3 (ID), GPIO12-15 (pins)
- **Jours** : 0=Dimanche, 1=Lundi, ..., 6=Samedi
- **Temps** : Format 24h `"HH:MM"` (string)
- **Timestamp** : Unix seconds (integer)
- **États** : `ON`/`OFF` (uppercase), 0/1 (API)

### Codes Couleur UI
- 🟢 **Vert** `#28a745` = relay ON, succès
- 🔴 **Rouge** `#dc3545` = relay OFF, danger
- 🔵 **Bleu** `#667eea` = primaire, éléments interactifs
- ⚪ **Gris** `#f0f0f0` = background secondaire

### Styles Boutons (Mobile)
- Hauteur minimum **48px** (touch target)
- Padding **12px 16px** min
- Border-radius **6px**
- Transition **0.3s**

---

## 🚀 Commandes Utiles

```bash
# Lancer serveur Node
npm start

# Tests
npm test

# Config par défaut chargée
curl http://localhost:3000/api/config

# Toggle relay 0 (ON)
curl -X POST http://localhost:3000/api/relay/0/toggle \
  -H "Content-Type: application/json"

# Ajouter schedule pour relay 0
curl -X POST http://localhost:3000/api/relay/0/schedules \
  -H "Content-Type: application/json" \
  -d '{
    "startTime":"08:00",
    "endTime":"15:00",
    "daysOfWeek":[1,2,3,4,5],
    "enabled":true
  }'
```

---

## 📂 Arborescence Complète

```
ESP8266_RelayModule/
├── .github/
│   └── copilot-instructions.md     ← TU ES ICI (contexte partagé)
├── SPECS.md                         ← Documentation hardware/data model
├── IMPLEMENTATION_PLAN.md           ← Roadmap Phases 1-3
├── platformio.ini                   ← Config PlatformIO
│
├── src/
│   └── main.cpp                     ← ESP (Phase 3)
│
├── SERVER_TEST/
│   ├── package.json
│   ├── README.md
│   ├── server.js
│   ├── rtc.js
│   ├── storage.js
│   ├── scheduler.js
│   ├── public/
│   │   ├── index.html
│   │   ├── css/style.css
│   │   └── js/app.js
│   └── tests/
│       ├── api.test.js
│       ├── rtc.test.js
│       ├── scheduler.test.js
│       └── storage.test.js
│
└── docs/
    ├── PHASE1_COMPLETION.md         ← Checklist Phase 1 ✅
    ├── TODO.md                      ← Tracking tâches
    └── LastPrompt_guidelines.md     ← Context historique
```

---

## 💡 Notes pour Continuation

### Phase 1 - COMPLÉTÉE ✅
- ✅ API serveur Node.js (10 endpoints)
- ✅ Tests 50+ cas
- ✅ Interface mobile-first (HTML/CSS/JS vanilla)
- ✅ Gestion temps/schedules

### Phase 2 - EN COURS 🛠️
- 🛠️ Améliorations UI (animation, transitions)
- 🛠️ PWA offline (Service Workers)
- 🛠️ Tests interactions UI
- 🛠️ Optimisation perf mobile

### Phase 3 - À FAIRE ⏳
- ⏳ Portage ESP8266 (C++)
- ⏳ DS3231 RTC I2C driver
- ⏳ SPIFFS storage
- ⏳ WiFi AP embedded

---

## 🔗 Ressources

- **PC Dev** : Tous fichiers `.github/`, `SERVER_TEST/`, `docs/`
- **Git Sync** : Push changes → pull sur autre PC
- **API Docs** : `SERVER_TEST/README.md`
- **Specs Hardware** : `SPECS.md`

---

**Dernier modifié** : 13 Avril 2026  
**Statut** : À jour pour Phase 2  
**Contexte** : Synchronisé via `.github/copilot-instructions.md`
