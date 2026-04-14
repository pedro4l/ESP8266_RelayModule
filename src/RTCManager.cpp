#include "RTCManager.h"

RTCManager::RTCManager() {
    bootTime = time(nullptr);
}

bool RTCManager::begin() {
    if (!rtc.begin()) {
        Serial.println("[RTC] DS3231 not found on I2C!");
        return false;
    }
    
    // Check if RTC lost power (set to compile time)
    if (rtc.lostPower()) {
        Serial.println("[RTC] RTC lost power, setting to compile time");
        rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
    }
    
    initialized = true;
    Serial.println("[RTC] DS3231 initialized successfully");
    return true;
}

void RTCManager::setTime(uint32_t timestamp, int8_t timezoneOffset) {
    // Adjust for timezone
    timestamp += (timezoneOffset * 3600);
    
    // Set RTC
    rtc.adjust(DateTime(timestamp));
    
    syncedAt = timestamp;
    Serial.printf("[RTC] Time synced: %u (TZ offset: %d)\n", timestamp, timezoneOffset);
}

RTCManager::TimeInfo RTCManager::getTime() {
    DateTime now = rtc.now();
    TimeInfo info;
    
    info.timestamp = (uint32_t)now.unixtime();
    info.hours = now.hour();
    info.minutes = now.minute();
    info.seconds = now.second();
    info.dayOfWeek = now.dayOfTheWeek();  // 0=Sunday, 1=Monday, ..., 6=Saturday
    
    return info;
}

RTCManager::TimeInfo RTCManager::getScheduleTime(int8_t timezoneOffset) {
    TimeInfo info = getTime();
    
    // Apply timezone offset
    int totalSeconds = (info.hours * 3600) + (info.minutes * 60) + info.seconds;
    totalSeconds += (timezoneOffset * 3600);
    
    // Handle day wrapping
    if (totalSeconds < 0) {
        totalSeconds += 86400;
        info.dayOfWeek = (info.dayOfWeek - 1 + 7) % 7;
    } else if (totalSeconds >= 86400) {
        totalSeconds -= 86400;
        info.dayOfWeek = (info.dayOfWeek + 1) % 7;
    }
    
    info.hours = totalSeconds / 3600;
    info.minutes = (totalSeconds % 3600) / 60;
    info.seconds = totalSeconds % 60;
    
    return info;
}

String RTCManager::formatTime() {
    DateTime now = rtc.now();
    char buffer[30];
    snprintf(buffer, sizeof(buffer), "%04d-%02d-%02dT%02d:%02d:%02d",
             now.year(), now.month(), now.day(),
             now.hour(), now.minute(), now.second());
    return String(buffer);
}

void RTCManager::printTime() {
    DateTime now = rtc.now();
    Serial.printf("[RTC] %04d-%02d-%02d %02d:%02d:%02d (DoW: %d)\n",
                  now.year(), now.month(), now.day(),
                  now.hour(), now.minute(), now.second(),
                  now.dayOfTheWeek());
}
