#include "StorageManager.h"

StorageManager::StorageManager() {
    // Initialize relay array with defaults
    for (int i = 0; i < 4; i++) {
        relays[i].id = i;
        relays[i].pin = 12 + i;  // GPIO12, 13, 14, 15
        relays[i].enabled = true;
        relays[i].manualState = 0;
        relays[i].scheduleCount = 0;
        
        // Name relays
        switch (i) {
            case 0: relays[i].name = "Relay 1"; break;
            case 1: relays[i].name = "Relay 2"; break;
            case 2: relays[i].name = "Relay 3"; break;
            case 3: relays[i].name = "Relay 4"; break;
        }
    }
    logCount = 0;
}

bool StorageManager::begin() {
    if (!LittleFS.begin()) {
        Serial.println("[Storage] LittleFS mount failed!");
        return false;
    }
    
    Serial.println("[Storage] LittleFS mounted successfully");
    
    // Try to load config, fall back to defaults if missing/corrupted
    if (!loadConfig()) {
        Serial.println("[Storage] Using default configuration");
    }
    
    return true;
}

DynamicJsonDocument StorageManager::createDefaultConfig() {
    DynamicJsonDocument doc(2048);
    
    doc["device"]["name"] = "RelayControl";
    doc["device"]["version"] = "1.0.0";
    doc["device"]["timezone"] = 0;
    
    // Create 4 relay entries with empty schedules
    for (int i = 0; i < 4; i++) {
        doc["relays"][i]["id"] = i;
        doc["relays"][i]["pin"] = 12 + i;
        doc["relays"][i]["name"] = relays[i].name;
        doc["relays"][i]["enabled"] = true;
        doc["relays"][i]["manualState"] = 0;
        
        // Empty schedules array
        doc["relays"][i]["schedules"] = JsonArray();
    }
    
    return doc;
}

bool StorageManager::loadConfig() {
    if (!LittleFS.exists(CONFIG_FILE)) {
        Serial.println("[Storage] Config file not found, creating default");
        return saveConfig();
    }
    
    File file = LittleFS.open(CONFIG_FILE, "r");
    if (!file) {
        Serial.println("[Storage] Failed to open config file");
        return false;
    }
    
    DynamicJsonDocument doc(2048);
    DeserializationError error = deserializeJson(doc, file);
    file.close();
    
    if (error) {
        Serial.printf("[Storage] JSON parse error: %s\n", error.c_str());
        return false;
    }
    
    // Load relay data
    for (int i = 0; i < 4 && i < doc["relays"].size(); i++) {
        JsonObject relayObj = doc["relays"][i];
        
        relays[i].id = relayObj["id"] | i;
        relays[i].pin = relayObj["pin"] | (12 + i);
        relays[i].name = relayObj["name"].as<String>();
        relays[i].enabled = relayObj["enabled"] | true;
        relays[i].manualState = relayObj["manualState"] | 0;
        relays[i].scheduleCount = 0;
        
        // Load schedules
        if (relayObj.containsKey("schedules")) {
            for (int j = 0; j < relayObj["schedules"].size() && j < MAX_SCHEDULES_PER_RELAY; j++) {
                JsonObject schedObj = relayObj["schedules"][j];
                
                Schedule& sched = relays[i].schedules[j];
                sched.scheduleId = schedObj["scheduleId"] | (j + 1);
                sched.startTime = schedObj["startTime"].as<String>();
                sched.endTime = schedObj["endTime"].as<String>();
                sched.enabled = schedObj["enabled"] | true;
                
                // Load days of week
                for (int k = 0; k < 7 && k < schedObj["daysOfWeek"].size(); k++) {
                    sched.daysOfWeek[k] = schedObj["daysOfWeek"][k] | 0;
                }
                
                relays[i].scheduleCount++;
            }
        }
    }
    
    Serial.println("[Storage] Config loaded successfully");
    return true;
}

bool StorageManager::saveConfig() {
    DynamicJsonDocument doc(2048);
    
    doc["device"]["name"] = "RelayControl";
    doc["device"]["version"] = "1.0.0";
    
    // Save relays
    for (int i = 0; i < 4; i++) {
        doc["relays"][i]["id"] = relays[i].id;
        doc["relays"][i]["pin"] = relays[i].pin;
        doc["relays"][i]["name"] = relays[i].name;
        doc["relays"][i]["enabled"] = relays[i].enabled;
        doc["relays"][i]["manualState"] = relays[i].manualState;
        
        // Save schedules
        for (int j = 0; j < relays[i].scheduleCount; j++) {
            Schedule& sched = relays[i].schedules[j];
            doc["relays"][i]["schedules"][j]["scheduleId"] = sched.scheduleId;
            doc["relays"][i]["schedules"][j]["startTime"] = sched.startTime;
            doc["relays"][i]["schedules"][j]["endTime"] = sched.endTime;
            doc["relays"][i]["schedules"][j]["enabled"] = sched.enabled;
            
            // Save days
            for (int k = 0; k < 7; k++) {
                doc["relays"][i]["schedules"][j]["daysOfWeek"][k] = sched.daysOfWeek[k];
            }
        }
    }
    
    File file = LittleFS.open(CONFIG_FILE, "w");
    if (!file) {
        Serial.println("[Storage] Failed to open config file for writing");
        return false;
    }
    
    if (serializeJson(doc, file) == 0) {
        Serial.println("[Storage] Failed to write config");
        file.close();
        return false;
    }
    
    file.close();
    Serial.println("[Storage] Config saved successfully");
    return true;
}

Relay* StorageManager::getRelay(uint8_t id) {
    if (id >= 4) return nullptr;
    return &relays[id];
}

uint16_t StorageManager::addSchedule(uint8_t relayId, const Schedule& schedule) {
    if (relayId >= 4) return 0;
    
    Relay& relay = relays[relayId];
    if (relay.scheduleCount >= MAX_SCHEDULES_PER_RELAY) return 0;
    
    uint16_t newId = relayId * 100 + relay.scheduleCount;
    relay.schedules[relay.scheduleCount] = schedule;
    relay.schedules[relay.scheduleCount].scheduleId = newId;
    relay.scheduleCount++;
    
    saveConfig();
    Serial.printf("[Storage] Schedule added: relay %d, ID %d\n", relayId, newId);
    
    return newId;
}

bool StorageManager::updateSchedule(uint8_t relayId, uint16_t scheduleId, const Schedule& updates) {
    if (relayId >= 4) return false;
    
    Relay& relay = relays[relayId];
    for (int i = 0; i < relay.scheduleCount; i++) {
        if (relay.schedules[i].scheduleId == scheduleId) {
            relay.schedules[i] = updates;
            relay.schedules[i].scheduleId = scheduleId;
            saveConfig();
            return true;
        }
    }
    
    return false;
}

bool StorageManager::deleteSchedule(uint8_t relayId, uint16_t scheduleId) {
    if (relayId >= 4) return false;
    
    Relay& relay = relays[relayId];
    for (int i = 0; i < relay.scheduleCount; i++) {
        if (relay.schedules[i].scheduleId == scheduleId) {
            // Shift remaining schedules
            for (int j = i; j < relay.scheduleCount - 1; j++) {
                relay.schedules[j] = relay.schedules[j + 1];
            }
            relay.scheduleCount--;
            saveConfig();
            return true;
        }
    }
    
    return false;
}

Schedule* StorageManager::getSchedule(uint8_t relayId, uint16_t scheduleId) {
    if (relayId >= 4) return nullptr;
    
    Relay& relay = relays[relayId];
    for (int i = 0; i < relay.scheduleCount; i++) {
        if (relay.schedules[i].scheduleId == scheduleId) {
            return &relay.schedules[i];
        }
    }
    
    return nullptr;
}

void StorageManager::addLog(uint8_t relayId, const String& action, const String& source) {
    if (logCount >= MAX_RELAY_LOGS) {
        // Shift older logs
        for (int i = 0; i < MAX_RELAY_LOGS - 1; i++) {
            logs[i] = logs[i + 1];
        }
        logCount--;
    }
    
    logs[logCount].timestamp = time(nullptr);
    logs[logCount].relayId = relayId;
    logs[logCount].action = action;
    logs[logCount].source = source;
    logCount++;
}

RelayLog* StorageManager::getLogs(uint8_t limit, uint8_t offset) {
    return logs;  // Caller should iterate max(limit, logCount)
}

uint16_t StorageManager::getLogCount() {
    return logCount;
}

void StorageManager::clearLogs() {
    logCount = 0;
    Serial.println("[Storage] Logs cleared");
}

void StorageManager::printConfig() {
    for (int i = 0; i < 4; i++) {
        Relay& r = relays[i];
        Serial.printf("[Storage] Relay %d: %s (GPIO%d) - %d schedules\n",
                      r.id, r.name.c_str(), r.pin, r.scheduleCount);
    }
}

size_t StorageManager::getStorageUsed() {
    // LittleFS doesn't provide FSInfo - return 0 for now
    return 0;
}

size_t StorageManager::getStorageTotal() {
    // ESP8266 has 4MB flash - SPIFFS/LittleFS typically uses ~1-2MB
    return 1024 * 1024;  // 1MB approx
}


