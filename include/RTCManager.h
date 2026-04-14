/*
 * RTCManager.h - DS3231 Real-Time Clock Manager
 * I2C interface (GPIO4=SDA, GPIO5=SCL) on ESP8266
 */

#ifndef RTC_MANAGER_H
#define RTC_MANAGER_H

#include <Arduino.h>
#include <RTClib.h>  // Adafruit RTClib library
#include <time.h>

class RTCManager {
private:
    RTC_DS3231 rtc;
    bool initialized = false;
    time_t bootTime = 0;
    time_t syncedAt = 0;
    
public:
    RTCManager();
    bool begin();
    
    // Set time from external source (browser timestamp)
    void setTime(uint32_t timestamp, int8_t timezoneOffset = 0);
    
    // Get current time as struct
    struct TimeInfo {
        uint32_t timestamp;
        int hours;
        int minutes;
        int seconds;
        int dayOfWeek;  // 0=Sun, 1=Mon, ... 6=Sat
    };
    
    TimeInfo getTime();
    TimeInfo getScheduleTime(int8_t timezoneOffset = 0);
    
    // Format time as string (ISO8601-like)
    String formatTime();
    
    // Debug
    void printTime();
};

#endif
