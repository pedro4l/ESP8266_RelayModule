/*
 * SchedulerManager.h - Schedule Matching Engine
 * Evaluates time-based schedules for relay control
 */

#ifndef SCHEDULER_MANAGER_H
#define SCHEDULER_MANAGER_H

#include <Arduino.h>
#include "RTCManager.h"
#include "StorageManager.h"

struct RelayState {
    uint8_t relayId;
    uint8_t currentState;   // 0=OFF, 1=ON
    uint8_t scheduleState;  // State from schedules
    uint8_t manualState;    // State from manual override
    bool manualOverride;    // Is manual override active?
};

class SchedulerManager {
private:
    RTCManager* rtc;
    StorageManager* storage;
    
    uint8_t relayStates[4];           // Current state of each relay
    uint32_t lastUpdateTime = 0;      // Timestamp of last update
    uint32_t lastChangeTime[4] = {0}; // Last change time per relay (hysteresis)
    
    uint8_t manualOverride[4] = {0};  // Manual override state per relay
    bool manualActive[4] = {false};   // Is manual override active?
    
    static const uint32_t HYSTERESIS_SECONDS = 60; // Prevent flapping
    
    // Helper functions
    uint16_t timeToMinutes(const String& timeStr);
    bool isTimeInRange(uint16_t currentMinutes, const String& startTime, const String& endTime);
    
public:
    SchedulerManager(RTCManager* rtcMgr, StorageManager* storageMgr);
    
    // Initialize with current state
    void begin();
    
    // Get schedule-based state for relay
    uint8_t getScheduleState(uint8_t relayId);
    
    // Update all relay states (should be called periodically)
    void updateRelayStates();
    
    // Manual override
    void setManualOverride(uint8_t relayId, uint8_t state);
    void clearManualOverride(uint8_t relayId);
    
    // Get current state (considers schedule + manual)
    uint8_t getRelayState(uint8_t relayId);
    
    // Debug
    void printDebugInfo();
    String getDebugJSON();
};

#endif
