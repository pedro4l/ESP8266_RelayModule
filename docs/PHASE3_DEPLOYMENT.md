# Phase 3 - Portage ESP8266 - Guide de Installation

**Date**: 2026-04-13  
**Statut**: ⏳ Prêt pour déploiement  
**Cible**: NodeMCU v2 (ESP-12F) sur COM5

---

## 📋 Vue d'ensemble

Le code C++ pour ESP8266 est maintenant **complet**:
- ✅ 3 modules créés (RTCManager, StorageManager, SchedulerManager)
- ✅ Main.cpp final (complet, 540+ lignes) 
- ✅ API REST 10 endpoints
- ✅ Gestion 4 relais + RTC DS3231 + SPIFFS

**Fichiers créés**:
```
include/
├── RTCManager.h
├── StorageManager.h
└── SchedulerManager.h

src/
├── main.cpp (OLD - à remplacer)
├── main_final.cpp (NEW - utiliser celui-ci)
├── RTCManager.cpp
├── StorageManager.cpp
└── SchedulerManager.cpp

platformio.ini (UPDATED - avec dépendances)
```

---

## 🔧 Étapes de Déploiement

### Étape 1: Mise à jour main.cpp

**Option A - Si vous avez accès à VS Code sur PC**:
```bash
# Dans VS Code, ESP8266_RelayModule/
# 1. Supprimer le contenu de src/main.cpp
# 2. Copier le contenu de src/main_final.cpp dans src/main.cpp  
# 3. Sauvegarder
```

**Option B - Manuellement**:
```
Renommer: src/main.cpp → src/main.cpp.backup
Renommer: src/main_final.cpp → src/main.cpp
```

### Étape 2: Préparation Fichiers HTML/CSS/JS

L'interface Web doit être chargée en SPIFFS. Deux options :

#### Option A: Depuis PC (RECOMMANDÉE)

1. **Lister les fichiers modifiés**:
   ```bash
   cd SERVER_TEST/public/ui
   dir
   # Doit contenir: index.html, style.css, app.js
   ```

2. **Préparer une archive SPIFFS** (nécessite spiffsgen.py):
   ```bash
   # Installer spiffs tool
   python -m pip install spiffsgen
   
   # Créer image SPIFFS
   spiffsgen.py 1m data/spiffs.bin public/ui --auto-format
   ```

3. **Uploader l'image SPIFFS** via Arduino IDE:
   - Sketch → Export Compiled Binary
   - Outils → ESP Image Merger
   - Fusionner firmware + spiffs.bin
   - Uploader à l'adresse 0xF00000 (SPIFFS base)

#### Option B: Upload via Web (Si déjà déployé)

1. Compiler + uploader firmware d'abord (sans HTML)
2. Accéder à http://192.168.4.1/upload
3. Envoyer les fichiers HTML/CSS/JS

#### Option C: Intégrer HTML en PROGMEM (Fallback minimal)

Si vous n'avez pas SPIFFS prêt, un index.html minimaliste peut être embarqué :

Ajouter au main.cpp après les includes:
```cpp
const char* minimalHTML = R"HTML(
<!DOCTYPE html>
<html>
<head><title>Relay Control</title></head>
<body><h1>Relay Control</h1>
<p>Les fichiers UI doivent être uploadés en SPIFFS</p>
<button onclick="fetch('/api/relay/0/set', {
  method: 'POST', 
  body: JSON.stringify({state: 1})
})">Relay 1 ON</button>
</body>
</html>
)HTML";
```

Puis dans handleServeFile():
```cpp
if (uri == "/") {
    server.send(200, "text/html", minimalHTML);
}
```

---

### Étape 3: Vérification des Dépendances

Ouvrir `platformio.ini` et vérifier :

```ini
[env:relay_module]
...
lib_deps =
    arduino-libraries/RTClib @ ^2.1.1
    bblanchon/ArduinoJson @ ^6.21.2
```

PlatformIO va télécharger automatiquement ✅

---

### Étape 4: Compilation

```bash
# Depuis ESP8266_RelayModule/
platformio run --environment relay_module
```

**Attendu**:
```
Memory usage:
  Code: 550KB (max 800KB)
  RAM: 45KB (max 80KB)
  
Building .pio/build/relay_module/firmware.bin
✓ SUCCESS
```

Si ERREUR → voir **Dépannage** (section finale)

---

### Étape 5: Upload Firmware

```bash
platformio upload --environment relay_module
```

**Attendu**:
```
Uploading .pio/build/relay_module/firmware.bin
Serial timeout reading packet header
Hard resetting via RTS pin
✓ SUCCESS
```

**Si erreur "Hard resetting"**:
- Relâcher le bouton FLASH
- Relâcher le bouton RST
- Attendre 2 secondes
- Relancer l'upload

---

### Étape 6: Vérification Serial (Important!)

```bash
platformio device monitor --environment relay_module --baud 115200
```

**Attendu** (dans les logs):
```
╔════════════════════════════════════════╗
║ ESP8266 Relay Module Control System    ║
║        Version 2.0 - Complete          ║
╚════════════════════════════════════════╝

[GPIO] Initializing relay pins...
[GPIO] All pins configured
[Boot] Initializing SPIFFS...
[Storage] SPIFFS mounted successfully
[RTC] DS3231 initialized successfully
[Boot] Initializing WiFi AP...
[WiFi] AP started: RelayControl
[WiFi] IP Address: 192.168.4.1
✓ System ready!
✓ Free heap: XXXXX bytes
✓ SPIFFS: Used / Total bytes
```

---

## ✅ Validation Post-Déploiement

### 1. **Connexion WiFi**

```bash
# Depuis PC ou téléphone
# WiFi → "RelayControl"  
# Mot de passe: "12345678"
# IP: http://192.168.4.1
```

### 2. **Test API (curl)**

```bash
# Vérifier la config
curl http://192.168.4.1/api/config

# Vérifier l'heure
curl http://192.168.4.1/api/time

# Activer Relay 0
curl -X POST http://192.168.4.1/api/relay/0/set \
  -H "Content-Type: application/json" \
  -d '{"state":1}'

# Doit voir le relais de GPIO12 s'activer (LED clique)
```

### 3. **Test Interface Web**

Ouvrir navigateur → `http://192.168.4.1`

↪️ Si la page charge:
- Dashboard affiche 4 relais ✓
- Time display montre l'heure ✓
- Boutons ON/OFF répondent ✓

↪️ Si "Not found / 404":
- HTML files not in SPIFFS
- Voir **Option C** (HTML minimaliste)

### 4. **Test DS3231 RTC**

Dans Serial Monitor:
```bash
[RTC] DS3231 initialized successfully
```

Si **ERREUR "DS3231 not found"**:
- Vérifier le câblage I2C (GPIO4=SDA, GPIO5=SCL)
- Vérifier l'alimentation 3.3V sur le module DS3231
- Exécuter un i2cdetect pour voir si le chip répond

### 5. **Test Planification**

```bash
# Ajouter un planning (08:00-15:00, tous les jours)
curl -X POST http://192.168.4.1/api/relay/0/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "startTime":"08:00",
    "endTime":"15:00",
    "daysOfWeek":[0,1,2,3,4,5,6],
    "enabled":true
  }'

# Sync l'heure à 09:00
curl -X POST http://192.168.4.1/api/time \
  -H "Content-Type: application/json" \
  -d '{"timestamp":XXXX,"timezone":0}'  

# Vérifier que le relais s'active
curl http://192.168.4.1/api/relay/0/status
# Doit retourner {"state": 1}
```

---

## ⚠️ Dépannage

### Compilation - "RTCManager.h: No such file"

**Cause**: Fichiers headers dans workdir incorrect
**Solution**:
```bash
# Vérifier structure
ls include/RTCManager.h        # ✓ Doit exister
ls src/*.cpp                   # ✓ Doit avoir cpp
```

### Compilation - "ArduinoJson not found"

**Cause**: Dépendances PlatformIO non téléchargées
**Solution**:
```bash
platformio lib list                    # Voir les libs
platformio lib install "ArduinoJson"   # Re-installer
platformio run -t clean               # Nettoyer le build
platformio run                         # Recompiler
```

### Upload - "Port COM5 not found"

**Cause**: ESP8266 non reconnu ou débranché
**Solution**:
```bash
# Vérifier le port
platformio device list

# Si absent: rebrancher USB
# Attendre 2-3 secondes
# Essayer à nouveau
```

### RTC - "DS3231 not found on I2C"

**Cause**: Câblage I2C ou adresse incorrecte
**Solution**:
```cpp
// Dans RTCManager.cpp, ajouter ceci pour debug:
if (!rtc.begin()) {
    Serial.println("Scanning I2C...");
    Wire.begin();
    for (int i = 0; i < 127; i++) {
        Wire.beginTransmission(i);
        if (Wire.endTransmission() == 0) {
            Serial.printf("Found device at 0x%02X\n", i);
        }
    }
}
```

DS3231 normal: address = **0x68**

### Interface Web - "404 Not Found"

**Cause**: Fichiers HTML/CSS/JS pas en SPIFFS
**Options**:
1. ✅ Uploader SPIFFS image (Étape 2, Option A)
2. ✅ Implémenter HTML minimaliste (Étape 2, Option C)
3. ✅ Ou accéder directement via API (curl)

---

## 🔌 Intégration Matérielle Finale

Avant de mettre en prod, assemblez complètement:

| Composant | GPIO | Vérif |
|-----------|------|-------|
| Relay 1 | GPIO12 (D6) | ✓ Relais clique |
| Relay 2 | GPIO13 (D7) | ✓ Relais clique |
| Relay 3 | GPIO14 (D5) | ✓ Relais clique |
| Relay 4 | GPIO15 (D8) | ✓ Relais clique |
| RTC SDA | GPIO4 (D2) | ✓ i2cdetect 0x68 |
| RTC SCL | GPIO5 (D1) | ✓ Échangé avec SDA |
| LED | GPIO2 (D4) | ✓ Clignote |
| Power | 5V → 3.3V | ✓ Voltmètre |

---

## 📊 Succès Phase 3

| Critère | Statut |
|---------|--------|
| Firmware compile | ✓ |
| Firmware upload | ✓ |
| WiFi AP "RelayControl" visible | ✓ |
| Connexion IP 192.168.4.1 OK | ✓ |
| API /config répond | ✓ |
| Relais 0 s'active (GPIO12) | ✓ |
| RTC synchronisé | ✓ |
| Scheduling fonctionne | ✓ |
| Interface Web charge | ✓ |
| Persistence SPIFFS OK | ✓ |
| Aucun crash 5 min runtime | ✓ |

---

**Quand tout est ✓: PHASE 3 COMPLÉTÉE ! 🎉**

---

Fichiers importants pour référence:
- [Schéma GPIO](../SPECS.md#-gpio)
- [API Endpoints](../SPECS.md#-api-rest)
- [Logs/Debug](../src/main_final.cpp#L500)

Besoin d'aide? Vérifier les logs Serial ou créer une issue.
