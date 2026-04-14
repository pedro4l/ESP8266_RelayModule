# ⚡ PHASE 3 - DÉPLOIEMENT EXPRESS (5 MINUTES)

**Objectif**: Charger le firmware C++ sur l'ESP8266 et vérifier que tout marche.

---

## 🚀 3 ÉTAPES RAPIDES

### 1️⃣ Remplacer main.cpp

```bash
# Option simple: Dans PlatformIO, ouvrir src/main_final.cpp
# → Copier tout le contenu
# → Coller dans src/main.cpp  
# → Sauvegarder (Ctrl+S)
```

### 2️⃣ Compiler & Upload

```bash
# Dans le terminal PlatformIO (ou PowerShell):
cd "Chemin\vers\ESP8266_RelayModule"

# Compiler
platformio run --environment relay_module

# Uploader (assurer-vous que COM5 est correct)
platformio upload --environment relay_module

# Attendre "SUCCESS" dans les logs
```

**⚠️ Important**: Si vous voyez "Hard resetting via RTS pin":
- C'est NORMAL - Attendez simplement 3 secondes
- L'upload continue en arrière-plan

### 3️⃣ Vérifier que ça marche

```bash
# Terminal: Voir les logs
platformio device monitor --environment relay_module

# Attendre cet output:
# ✓ System ready!
# ✓ Free heap: XXXXX bytes
```

**✅ C'EST BON!** Le firmware est sur l'ESP.

---

## 📱 Test Quick (2 minutes)

Depuis votre téléphone ou PC:

1. **WiFi** → Chercher "RelayControl" → Connecter
   - Password: `12345678`

2. **Navigateur** → Aller à `192.168.4.1`
   - ✓ Vous devez voir l'interface Web

3. **Tester un relais**:
   - Dashboard → Cliquer ON sur "Relay 1"
   - ✓ Vous devez l'entendre "cliquer" (GPIO12)

4. **Test rapide API** (optional):
   ```powershell
   Invoke-WebRequest http://192.168.4.1/api/config
   ```
   - ✓ Réponse JSON avec config

---

## ⚠️ Si ça ne marche pas

| Problème | Solution |
|----------|----------|
| "Port COM5 not found" | Rebrancher ESP, attendre 3 sec |
| "Hard resetting" timeout | Normal - attendez simplement |
| Compilate error "RTCManager.h" | Vérifier que `include/` existe |
| Firmware empty/black screen | Vérifier upload_speed (115200) |
| WiFi "RelayControl" absente | Vérifier Serial logs (module crash?) |
| Page 404 "Not found" | HTML files pas en SPIFFS (normal v1, fix v2) |

**Plus de détails** → Lire complètement: [PHASE3_DEPLOYMENT.md](./PHASE3_DEPLOYMENT.md)

---

## 📊 Checklist Succès

Cocher à mesure:

- [ ] main.cpp remplacé par main_final.cpp
- [ ] `platformio run` compile sans erreur
- [ ] `platformio upload` termine avec SUCCESS
- [ ] Serial logs montrent "✓ System ready!"  
- [ ] WiFi "RelayControl" visible depuis téléphone
- [ ] Connexion IP 192.168.4.1 OK
- [ ] Relais 0 s'active quand on clique ON
- [ ] API /config retourne JSON

**Tout coché = Phase 3 ✅ SUCCÈS !**

---

**Besoin d'aide?** → [PHASE3_DEPLOYMENT.md](./PHASE3_DEPLOYMENT.md) pour guide complet
