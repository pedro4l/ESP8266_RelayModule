#include "SchedulerManager.h"

SchedulerManager::SchedulerManager(RTCManager* rtcMgr, StorageManager* storageMgr) 
    : rtc(rtcMgr), storage(storageMgr) {
    // Initialize relay states to OFF
    for (int i = 0; i < 4; i++) {
        relayStates[i] = 0;
        manualOverride[i] = 0;
        manualActive[i] = false;
    }
}

void SchedulerManager::begin() {
    Serial.println("[Scheduler] Initialized");
}

uint16_t SchedulerManager::timeToMinutes(const String& timeStr) {
    // Parse "HH:MM" format
    int colonIndex = timeStr.indexOf(':');
    if (colonIndex == -1) return 0;
    
    int hours = timeStr.substring(0, colonIndex).toInt();
    int minutes = timeStr.substring(colonIndex + 1).toInt();
    
    return (hours * 60) + minutes;
}

bool SchedulerManager::isTimeInRange(uint16_t currentMinutes, const String& startTime, const String& endTime) {
    uint16_t startMinutes = timeToMinutes(startTime);
    uint16_t endMinutes = timeToMinutes(endTime);
    
    if (startMinutes < endMinutes) {
        // Normal range (e.g., 08:00-15:00)
        return currentMinutes >= startMinutes && currentMinutes < endMinutes;
    } else {
        // Midnight crossing (e.g., 22:00-06:00)
        return currentMinutes >= startMinutes || currentMinutes < endMinutes;
    }
}

uint8_t SchedulerManager::getScheduleState(uint8_t relayId) {
    if (relayId >= 4) return 0;
    
    Relay* relay = storage->getRelay(relayId);
    if (!relay || !relay->enabled) return 0;
    
    RTCManager::TimeInfo timeInfo = rtc->getScheduleTime();
    
    // Check all schedules for this relay
    for (int i = 0; i < relay->scheduleCount; i++) {
        Schedule* sched = &relay->schedules[i];
        
        if (!sched->enabled) continue;
        
        // Check day of week
        if (sched->daysOfWeek[timeInfo.dayOfWeek] == 0) continue;
        
        // Check time range
        uint16_t currentMinutes = (timeInfo.hours * 60) + timeInfo.minutes;
        if (isTimeInRange(currentMinutes, sched->startTime, sched->endTime)) {
            return 1;  // At least one schedule matches -> ON
        }
    }
    
    return 0;  // No schedules match -> OFF
}

void SchedulerManager::updateRelayStates() {
    RTCManager::TimeInfo timeInfo = rtc->getTime();
    uint32_t currentTime = timeInfo.timestamp;
    
    for (int i = 0; i < 4; i++) {
        uint8_t newState;
        
        // Check if manual override is active
        if (manualActive[i]) {
            newState = manualOverride[i];
        } else {
            // Use schedule-based state
            newState = getScheduleState(i);
        }
        
        // Apply hysteresis to prevent flapping
        if (newState != relayStates[i]) {
            if (currentTime - lastChangeTime[i] >= HYSTERESIS_SECONDS) {
                relayStates[i] = newState;
                lastChangeTime[i] = currentTime;
                
                // Log state change
                String action = newState ? "ON" : "OFF";
                String source = manualActive[i] ? "manual" : "scheduler";
                storage->addLog(i, action, source);
                
                Serial.printf("[Scheduler] Relay %d -> %s (%s)\n", i, action.c_str(), source.c_str());
            }
        }
    }
}

void SchedulerManager::setManualOverride(uint8_t relayId, uint8_t state) {
    if (relayId >= 4) return;
    
    manualOverride[relayId] = state;
    manualActive[relayId] = true;
    
    // Update immediately
    updateRelayStates();
    
    Serial.printf("[Scheduler] Manual override relay %d -> %d\n", relayId, state);
}

void SchedulerManager::clearManualOverride(uint8_t relayId) {
    if (relayId >= 4) return;
    
    manualActive[relayId] = false;
    lastChangeTime[relayId] = 0;  // Reset hysteresis
    
    Serial.printf("[Scheduler] Manual override cleared for relay %d\n", relayId);
}

uint8_t SchedulerManager::getRelayState(uint8_t relayId) {
    if (relayId >= 4) return 0;
    return relayStates[relayId];
}

void SchedulerManager::printDebugInfo() {
    Serial.println("[Scheduler] Debug Info:");
    for (int i = 0; i < 4; i++) {
        Serial.printf("  Relay %d: State=%d | Schedule=%d | Manual=%d (active=%d)\n",
                      i, relayStates[i], getScheduleState(i), manualOverride[i], manualActive[i]);
    }
}

String SchedulerManager::getDebugJSON() {
    DynamicJsonDocument doc(512);
    RTCManager::TimeInfo timeInfo = rtc->getScheduleTime();
    
    doc["currentTime"]["hours"] = timeInfo.hours;
    doc["currentTime"]["minutes"] = timeInfo.minutes;
    doc["currentTime"]["dayOfWeek"] = timeInfo.dayOfWeek;
    
    JsonArray relays = doc["relayStates"].to<JsonArray>();
    for (int i = 0; i < 4; i++) {
        JsonObject relay = relays.createNestedObject();
        relay["id"] = i;
        relay["state"] = relayStates[i];
        relay["schedule"] = getScheduleState(i);
        relay["manual"] = manualActive[i] ? manualOverride[i] : -1;
    }
    
    String output;
    serializeJson(doc, output);
    return output;
}


