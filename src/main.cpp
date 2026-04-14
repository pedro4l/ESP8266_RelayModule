#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <ArduinoJson.h>
#include <LittleFS.h>
#include "RTCManager.h"
#include "StorageManager.h"
#include "SchedulerManager.h"

ESP8266WebServer server(80);
RTCManager rtc;
StorageManager storage;
SchedulerManager scheduler(&rtc, &storage);

const char* WIFI_SSID = "RelayControl";
const char* WIFI_PASS = "12345678";

// Configuration structure
struct RelayConfig {
    int pin;
    String name;
};

RelayConfig relayConfigs[4] = {
    {12, "Relay 1"},
    {13, "Relay 2"},
    {14, "Relay 3"},
    {15, "Relay 4"}
};

void handleGetConfig() {
    DynamicJsonDocument doc(1024);
    doc["success"] = true;
    String out;
    serializeJson(doc, out);
    server.send(200, "application/json", out);
}

void handleRoot() {
    File file = LittleFS.open("/index.html", "r");
    if (!file) {
        server.send(404, "text/plain", "File not found");
        return;
    }
    server.streamFile(file, "text/html");
    file.close();
}

void handleNotFound() {
    String message = "Endpoint not found\\n\\n";
    message += "Available endpoints:\\n";
    message += "GET /              - UI Dashboard\\n";
    message += "GET /api/config    - Configuration\\n";
    server.send(404, "text/plain", message);
}

void handleRelaysStatus() {
    DynamicJsonDocument doc(2048);
    doc["success"] = true;
    
    JsonArray relaysArray = doc.createNestedArray("relays");
    
    for (int i = 0; i < 4; i++) {
        JsonObject relayObj = relaysArray.createNestedObject();
        relayObj["id"] = i;
        relayObj["pin"] = relayConfigs[i].pin;
        relayObj["state"] = digitalRead(relayConfigs[i].pin);
        relayObj["name"] = relayConfigs[i].name;
    }
    
    String out;
    serializeJson(doc, out);
    server.send(200, "application/json", out);
}

void handleToggleRelay() {
    String uri = server.uri();
    // Parse: /api/relay/{id}/toggle
    int start = uri.indexOf("/relay/") + 7;
    int end = uri.indexOf("/toggle");
    
    if (start <= 6 || end <= start) {
        server.send(400, "application/json", "{\"error\":\"Invalid URL format\"}");
        return;
    }
    
    String idStr = uri.substring(start, end);
    int relayId = idStr.toInt();
    
    if (relayId < 0 || relayId > 3) {
        server.send(400, "application/json", "{\"error\":\"Invalid relay_id (0-3)\"}");
        return;
    }
    
    int pin = relayConfigs[relayId].pin;
    int currentState = digitalRead(pin);
    digitalWrite(pin, !currentState);
    int newState = digitalRead(pin);
    
    String response = String("{\"success\":true,\"relayId\":") + relayId + ",\"newState\":" + newState + "}";
    server.send(200, "application/json", response);
}

void handleGetTime() {
    DynamicJsonDocument doc(512);
    doc["success"] = true;
    
    RTCManager::TimeInfo time = rtc.getTime();
    doc["timestamp"] = time.timestamp;
    doc["hours"] = time.hours;
    doc["minutes"] = time.minutes;
    doc["seconds"] = time.seconds;
    doc["dayOfWeek"] = time.dayOfWeek;
    doc["formatted"] = rtc.formatTime();
    
    String out;
    serializeJson(doc, out);
    server.send(200, "application/json", out);
}

void handleSetTime() {
    if (!server.hasArg("plain")) {
        server.send(400, "application/json", "{\"success\":false,\"error\":\"No body\"}");
        return;
    }
    
    DynamicJsonDocument doc(512);
    DeserializationError error = deserializeJson(doc, server.arg("plain"));
    
    if (error) {
        server.send(400, "application/json", "{\"success\":false,\"error\":\"Invalid JSON\"}");
        return;
    }
    
    if (!doc.containsKey("timestamp")) {
        server.send(400, "application/json", "{\"success\":false,\"error\":\"Missing timestamp\"}");
        return;
    }
    
    unsigned long timestamp = doc["timestamp"];
    rtc.setTime(timestamp);
    
    DynamicJsonDocument response(256);
    response["success"] = true;
    response["timestamp"] = timestamp;
    
    String out;
    serializeJson(response, out);
    server.send(200, "application/json", out);
}

void handleSetRelay() {
    String uri = server.uri();
    int start = uri.indexOf("/relay/") + 7;
    int end = uri.indexOf("/set");
    
    if (start <= 6 || end <= start) {
        server.send(400, "application/json", "{\"error\":\"Invalid URL format\"}");
        return;
    }
    
    String idStr = uri.substring(start, end);
    int relayId = idStr.toInt();
    
    if (relayId < 0 || relayId > 3) {
        server.send(400, "application/json", "{\"error\":\"Invalid relay_id (0-3)\"}");
        return;
    }
    
    if (!server.hasArg("plain")) {
        server.send(400, "application/json", "{\"success\":false,\"error\":\"No body\"}");
        return;
    }
    
    DynamicJsonDocument doc(256);
    DeserializationError error = deserializeJson(doc, server.arg("plain"));
    
    if (error) {
        server.send(400, "application/json", "{\"success\":false,\"error\":\"Invalid JSON\"}");
        return;
    }
    
    if (!doc.containsKey("state")) {
        server.send(400, "application/json", "{\"success\":false,\"error\":\"Missing state\"}");
        return;
    }
    
    int newState = doc["state"].as<int>();
    int pin = relayConfigs[relayId].pin;
    digitalWrite(pin, newState);
    
    DynamicJsonDocument response(256);
    response["success"] = true;
    JsonObject data = response.createNestedObject("data");
    data["id"] = relayId;
    data["state"] = newState;
    data["pin"] = pin;
    
    String out;
    serializeJson(response, out);
    server.send(200, "application/json", out);
}

void handleConfigRelay() {
    String uri = server.uri();
    int start = uri.indexOf("/relay/") + 7;
    int end = uri.indexOf("/config");
    
    if (start <= 6 || end <= start) {
        server.send(400, "application/json", "{\"error\":\"Invalid URL format\"}");
        return;
    }
    
    String idStr = uri.substring(start, end);
    int relayId = idStr.toInt();
    
    if (relayId < 0 || relayId > 3) {
        server.send(400, "application/json", "{\"error\":\"Invalid relay_id (0-3)\"}");
        return;
    }
    
    if (!server.hasArg("plain")) {
        server.send(400, "application/json", "{\"success\":false,\"error\":\"No body\"}");
        return;
    }
    
    DynamicJsonDocument doc(256);
    DeserializationError error = deserializeJson(doc, server.arg("plain"));
    
    if (error) {
        server.send(400, "application/json", "{\"success\":false,\"error\":\"Invalid JSON\"}");
        return;
    }
    
    // Update name if provided
    if (doc.containsKey("name")) {
        relayConfigs[relayId].name = doc["name"].as<String>();
    }
    
    // Update GPIO if provided
    if (doc.containsKey("pin")) {
        int oldPin = relayConfigs[relayId].pin;
        int newPin = doc["pin"].as<int>();
        
        // Disable old pin
        digitalWrite(oldPin, LOW);
        pinMode(oldPin, INPUT);
        
        // Configure new pin
        relayConfigs[relayId].pin = newPin;
        pinMode(newPin, OUTPUT);
        digitalWrite(newPin, LOW);
    }
    
    DynamicJsonDocument response(256);
    response["success"] = true;
    JsonObject data = response.createNestedObject("data");
    data["id"] = relayId;
    data["name"] = relayConfigs[relayId].name;
    data["pin"] = relayConfigs[relayId].pin;
    
    String out;
    serializeJson(response, out);
    server.send(200, "application/json", out);
}

void setup() {
    Serial.begin(115200);
    delay(2000);  // Give Serial time to initialize
    Serial.println("\n\n[Boot] === RelayControl v1.0 ===");
    
    // Initialize GPIO
    Serial.println("[Boot] Initializing GPIO...");
    for (int i = 0; i < 4; i++) {
        pinMode(relayConfigs[i].pin, OUTPUT);
        digitalWrite(relayConfigs[i].pin, LOW);
    }
    Serial.println("[Boot] GPIO initialized");
    delay(100);
    
    // Initialize LittleFS
    Serial.println("[Boot] Initializing LittleFS...");
    if (!LittleFS.begin()) {
        Serial.println("[Boot] ERROR: LittleFS mount failed!");
    } else {
        Serial.println("[Boot] LittleFS mounted successfully");
    }
    delay(100);
    
    // Initialize RTC
    Serial.println("[Boot] Initializing RTC...");
    if (!rtc.begin()) {
        Serial.println("[Boot] WARNING: RTC init failed!");
    } else {
        Serial.println("[Boot] RTC initialized");
    }
    delay(100);
    
    // Initialize Storage
    Serial.println("[Boot] Initializing Storage...");
    if (!storage.begin()) {
        Serial.println("[Boot] ERROR: Storage init failed!");
    } else {
        Serial.println("[Boot] Storage initialized");
    }
    delay(100);
    
    // Reinitialize WiFi stack before starting AP
    WiFi.mode(WIFI_OFF);
    delay(100);
    
    // Initialize WiFi AP
    Serial.println("[Boot] Starting WiFi AP...");
    WiFi.mode(WIFI_AP);
    delay(100);
    
    bool apStarted = WiFi.softAP(WIFI_SSID, WIFI_PASS);
    if (!apStarted) {
        Serial.println("[Boot] ERROR: Failed to start WiFi AP!");
    } else {
        Serial.println("[Boot] WiFi AP started successfully");
    }
    
    IPAddress IP = WiFi.softAPIP();
    Serial.print("[Boot] WiFi AP IP: ");
    Serial.println(IP);
    Serial.printf("[Boot] SSID: %s\n", WIFI_SSID);
    delay(100);
    
    // Initialize Web Server
    Serial.println("[Boot] Starting Web Server...");
    server.on("/", HTTP_GET, handleRoot);
    server.on("/api/config", HTTP_GET, handleGetConfig);
    server.on("/api/relays/status", HTTP_GET, handleRelaysStatus);
    server.on("/api/relay/0/toggle", HTTP_POST, handleToggleRelay);
    server.on("/api/relay/1/toggle", HTTP_POST, handleToggleRelay);
    server.on("/api/relay/2/toggle", HTTP_POST, handleToggleRelay);
    server.on("/api/relay/3/toggle", HTTP_POST, handleToggleRelay);
    server.on("/api/relay/0/set", HTTP_POST, handleSetRelay);
    server.on("/api/relay/1/set", HTTP_POST, handleSetRelay);
    server.on("/api/relay/2/set", HTTP_POST, handleSetRelay);
    server.on("/api/relay/3/set", HTTP_POST, handleSetRelay);
    server.on("/api/relay/0/config", HTTP_POST, handleConfigRelay);
    server.on("/api/relay/1/config", HTTP_POST, handleConfigRelay);
    server.on("/api/relay/2/config", HTTP_POST, handleConfigRelay);
    server.on("/api/relay/3/config", HTTP_POST, handleConfigRelay);
    server.on("/api/time", HTTP_GET, handleGetTime);
    server.on("/api/time", HTTP_POST, handleSetTime);
    server.onNotFound(handleNotFound);
    server.begin();
    Serial.println("[Boot] Web Server started on port 80");
    
    Serial.println("[Boot] ✓ System ready!");
    Serial.println("[Boot] Connect to: RelayControl / Access: http://192.168.4.1/api/config");
}

void loop() {
    server.handleClient();
    delay(10);
}
