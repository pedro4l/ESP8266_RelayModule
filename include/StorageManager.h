/*
 * StorageManager.h - SPIFFS Configuration Persistence
 * Provides JSON-based config storage for ESP8266
 */

#ifndef STORAGE_MANAGER_H
#define STORAGE_MANAGER_H

#include <Arduino.h>
#include <ArduinoJson.h>
#include <LittleFS.h>

#define CONFIG_FILE "/config.json"
#define LOGS_FILE "/logs.json"
#define MAX_SCHEDULES_PER_RELAY 5
#define MAX_RELAY_LOGS 100

struct Schedule {
    uint16_t scheduleId;
    String startTime;      // "HH:MM"
    String endTime;        // "HH:MM"
    uint8_t daysOfWeek[7]; // [0]=Sun, [1]=Mon, ...
    bool enabled;
};

struct Relay {
    uint8_t id;            // 0-3
    uint8_t pin;           // GPIO number (12,13,14,15)
    String name;           // "Relay 1", etc
    bool enabled;
    uint8_t manualState;   // 0=OFF, 1=ON
    Schedule schedules[MAX_SCHEDULES_PER_RELAY];
    uint8_t scheduleCount;
};

struct RelayLog {
    uint32_t timestamp;
    uint8_t relayId;
    String action;         // "ON" or "OFF"
    String source;         // "schedule" or "manual"
};

class StorageManager {
private:
    Relay relays[4];
    RelayLog logs[MAX_RELAY_LOGS];
    uint16_t logCount = 0;
    
    DynamicJsonDocument createDefaultConfig();
    
public:
    StorageManager();
    bool begin();
    
    // Config management
    bool loadConfig();
    bool saveConfig();
    Relay* getRelay(uint8_t id);
    
    // Schedule management
    uint16_t addSchedule(uint8_t relayId, const Schedule& schedule);
    bool updateSchedule(uint8_t relayId, uint16_t scheduleId, const Schedule& updates);
    bool deleteSchedule(uint8_t relayId, uint16_t scheduleId);
    Schedule* getSchedule(uint8_t relayId, uint16_t scheduleId);
    
    // Logging
    void addLog(uint8_t relayId, const String& action, const String& source);
    RelayLog* getLogs(uint8_t limit, uint8_t offset = 0);
    uint16_t getLogCount();
    void clearLogs();
    
    // Utilities
    void printConfig();
    size_t getStorageUsed();
    size_t getStorageTotal();
};

#endif
