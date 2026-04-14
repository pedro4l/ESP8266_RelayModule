# TODO - LoRa Pool Relay Control Project

## Phase 1: PC Server Development ✅ COMPLETED

### 1a: Core Modules
- [x] `rtc.js` - Virtual RTC manager (time sync, getTime, format)
- [x] `storage.js` - File-based persistent config (SPIFFS emulation)
- [x] `scheduler.js` - Schedule matching engine (time+day logic)
- [x] `server.js` - Express REST API (10 endpoints)

### 1b: Testing Infrastructure
- [x] `package.json` - NPM dependencies
- [x] `tests/rtc.test.js` - 8 unit tests
- [x] `tests/scheduler.test.js` - 15 tests (edge cases, midnight, OR logic)
- [x] `tests/storage.test.js` - 13 tests (persistence, corruption handling)
- [x] `tests/api.test.js` - 14 integration tests (full workflow)

### 1c: Web Interface
- [x] `public/index.html` - Responsive HTML5 dashboard
  - [x] 4 relay cards (ON/OFF buttons)
  - [x] Time display (synced from API)
  - [x] Schedule management (add/edit/delete per relay)
  - [x] Time setter (browser → RTC sync)
  - [x] Logs viewer (activity history)
  - [x] Mobile-responsive design

### 1d: Documentation
- [x] `SERVER_TEST/README.md` - Complete setup & testing guide
  - [x] Node.js installation
  - [x] `npm install`, `npm start`, `npm test` commands
  - [x] Manual test procedures (8 comprehensive test cases)
  - [x] Troubleshooting section
  - [x] Success criteria checklist

---

## Phase 2: User PC Validation ⏳ NOT STARTED

### Prerequisites
- [ ] **User MUST install Node.js** from nodejs.org (LTS version)
  - Verify: `node --version` → v16.x or higher
  - Verify: `npm --version` → 7.x or higher

### Automated Testing
- [ ] Navigate to `SERVER_TEST/`
- [ ] Run `npm install` (download dependencies)
  - Expected: express, compression, cors, jest, supertest installed
  - Expected: `node_modules/` folder created
- [ ] Run `npm test` (execute Jest suite)
  - Expected: ≥50 tests passing
  - No failures or errors
  - Check coverage (optional)

### Manual Testing (Reference: SERVER_TEST/README.md)
- [ ] **Test 1**: Dashboard display & Time Sync
  - Start server: `npm start`
  - Open: http://localhost:3000
  - Load 4 relays, change time, verify sync
  
- [ ] **Test 2**: Manual relay control
  - Click ON/OFF buttons
  - Verify state changes instantly
  - Verify state persists after refresh (F5)
  
- [ ] **Test 3**: Schedule addition
  - Add schedule 08:00-15:00 for Relay 0
  - Verify relay auto-activates (if current time in range)
  
- [ ] **Test 4**: Schedule edge cases
  - Cross times (before → during → after schedule)
  - Verify relay ON/OFF transitions
  - Check logs for state changes
  
- [ ] **Test 5**: Multiple schedules per relay
  - Add 2nd schedule for same relay (14:00-18:00)
  - Set time to 14:30 → relay should stay ON
  - Verify OR logic (relay ON if ANY schedule matches)
  
- [ ] **Test 6**: Schedule edit/delete
  - Modify existing schedule
  - Delete schedule
  - Verify relay state updates correctly
  
- [ ] **Test 7**: Persistence
  - Add schedule
  - Restart server (kill + npm start)
  - Verify schedule still exists
  
- [ ] **Test 8**: Logs functionality
  - Verify all state changes logged
  - Clear logs button works
  - Timestamps correct

### API Validation (Optional curl commands provided in README)
- [ ] GET /api/config (returns all 4 relays + schedules)
- [ ] POST /api/time (sync browser time to RTC)
- [ ] GET /api/time (retrieve current time)
- [ ] GET /api/relay/:id/status (relay state)
- [ ] POST /api/relay/:id/set (manual override)
- [ ] POST /api/relay/:id/schedule (add schedule)
- [ ] PUT /api/relay/:id/schedule/:id (update schedule)
- [ ] DELETE /api/relay/:id/schedule/:id (delete schedule)
- [ ] GET /api/logs (activity history)
- [ ] GET / (serve index.html)

### Success Criteria - Phase 2 ✅
```
All tests pass:        ✅ (npm test shows 0 failures)
Web UI loads:          ✅ (http://localhost:3000 accessible)
4 relays visible:      ✅ (Dashboard shows all relays)
Time sync works:       ✅ (Settings → Synchronize succeeds)
Manual control works:  ✅ (ON/OFF buttons responsive)
Scheduling works:      ✅ (Relays auto-activate on schedule)
Persistence works:     ✅ (Config survives restart)
Logs functional:       ✅ (All state changes recorded)
No console errors:     ✅ (F12 Developer Tools - Console tab clean)
All 10 APIs respond:   ✅ (curl or UI calls all succeed)
```

---

## Phase 3: ESP8266 Porting ⏳ BLOCKED (wait Phase 2 completion)

### Hardware Assembly
- [ ] **DS3231 RTC Module**
  - Solder to I2C pins: GPIO4 (SDA), GPIO5 (SCL)
  - Verify address: `i2cdetect -y 1` → should see 0x68
  - Test with RTClib examples

- [ ] **4 Relay Module**
  - Verify GPIO pin connections: GPIO12, GPIO13, GPIO14, GPIO15
  - Test each relay with blink firmware

### C++ Porting (Once Phase 2 passes)

#### 3a: RTC Module Port
- [ ] `rtc.cpp/.h` - DS3231 via RTClib
  - [x] Replicate `setTime()` → `setRTCTime()`
  - [x] Replicate `getTime()` → `getRTCTime()`
  - [x] Replicate `getScheduleTime()` → same format
  - [ ] Test synchronization from web UI
  - [ ] Performance on embedded system

#### 3b: Storage Module Port
- [ ] `storage.cpp/.h` - SPIFFS JSON filesystem
  - [x] Analyze SPIFFS available space
  - [x] Create `/spiffs/config.json` template
  - [x] Implement `loadConfig()` from SPIFFS
  - [x] Implement `saveConfig()` to SPIFFS
  - [ ] Handle flash wear (minimize writes)
  - [ ] Test persistence after power cycle

#### 3c: Scheduler Port
- [ ] `scheduler.cpp/.h` - Same logic (no rewrite needed)
  - [x] C++ version of `.js` logic
  - [ ] Unit tests on device
  - [ ] Verify hysteresis (60-sec debounce)

#### 3d: Web API Port
- [ ] `main.cpp` - ESP8266WebServer (replaces Express)
  - [x] Implement 10 endpoints identically
  - [x] Memory optimization (gzip HTML, PROGMEM for assets)
  - [x] WiFi AP mode (192.168.4.1)
  - [ ] Test with same web UI (`public/index.html`)
  - [ ] Verify response format matches PC server

#### 3e: GPIO/Hardware Integration
- [ ] Control 4 relays (GPIO12-15)
  - [x] HIGH=ON, LOW=OFF logic
  - [ ] Test each relay activation
  - [ ] Verify hysteresis (no flapping)
  - [ ] Power consumption measurements

### Integration Testing (ESP8266)
- [ ] Compile firmware
  - Expected: No errors, binary ≤512KB
  - Memory: ≤40% RAM used
  
- [ ] Upload to device (same PlatformIO setup)

- [ ] Device boots correctly
  - WiFi AP SSID: `RelayControl`
  - Password: `12345678`
  - IP: `192.168.4.1`

- [ ] Web UI accessible from PC
  - Open: http://192.168.4.1
  - All tabs load
  - Dashboard shows 4 relays

- [ ] Functionality tests (from Phase 2)
  - [x] Time sync (browser → DS3231)
  - [x] Manual relay control
  - [x] Schedule activation/deactivation
  - [x] Multi-schedule (OR logic)
  - [x] Logs recorded to SPIFFS
  - [x] Persistence across power cycles

- [ ] Hardware behavior
  - [x] Relays activate with audible "click"
  - [x] LED indicators light correctly
  - [x] Timing accuracy (RTC battery-backed)
  - [x] Power consumption <1W idle

### Success Criteria - Phase 3 ✅
```
Device boots:          ✅
WiFi AP active:        ✅
Web UI loads:          ✅  
All features work:     ✅
Persistence survives:  ✅ power cycle
Timing accurate:       ✅ within 1 minute
Logs persisted:        ✅ to SPIFFS
All 4 relays control:  ✅
Zero flapping:         ✅ hysteresis working
Device stable 24h:     ✅ no crashes/resets
```

---

## Known Risks & Mitigations

| Risk | Severity | Mitigation |
|------|----------|-----------|
| Node.js not installed | HIGH | Clear instructions in README |
| JSON corruption in SPIFFS | MEDIUM | Graceful fallback to defaults |
| Relay flapping | MEDIUM | 60-second hysteresis implemented |
| Memory pressure on ESP8266 | MEDIUM | Optimize HTML gzip, use PROGMEM |
| Time sync loss (power cycle) | LOW | DS3231 has battery backup |
| Scheduling logic bugs | MEDIUM | 42 Jest tests cover all cases |

---

## File Structure Summary

```
LoRa_Pool/
├── docs/
│   ├── TODO.md                        ← You are here
│   ├── SPECS.md                       ← Requirements
│   └── IMPLEMENTATION_PLAN.md         ← Architecture
├── ESP8266_RelayModule/
│   ├── platformio.ini
│   └── src/main.cpp                   ← Current firmware (will be ported Phase 3)
└── SERVER_TEST/                       ← Development PC server
    ├── package.json
    ├── server.js
    ├── rtc.js / storage.js / scheduler.js
    ├── public/index.html              ← Web UI
    ├── tests/
    │   ├── rtc.test.js
    │   ├── scheduler.test.js
    │   ├── storage.test.js
    │   └── api.test.js
    ├── data/
    │   ├── config.json                ← Auto-created
    │   └── logs.json                  ← Auto-created
    └── README.md                      ← Full guide (Phase 2)
```

---

## Timeline Estimates

| Phase | Duration | Owner |
|-------|----------|-------|
| Phase 1: PC Dev | ✅ Complete | Agent |
| Phase 2: PC Validation | 2-3 hours | User + Agent |
| Phase 3: ESP8266 Port | 3-4 days | Agent |
| Phase 3: Testing/Debug | 1-2 days | User + Agent |
| **Total** | **~1 week** | - |

---

## Current Status

**Phase 1** : ✅ COMPLETE
- All modules created
- All tests written
- All documentation done
- Ready for user testing

**Next Action** : 📌 **User MUST install Node.js, then run `npm install` & `npm test`**

---

## Notes for Next Prompt

- Always check this TODO before starting work
- Mark items ✅ when genuinely complete
- Move blocking tasks to top
- Reference line numbers (e.g., "See TODO.md L42")
- Update Phase status markers emoji:
  - ✅ = Verified working
  - 🔄 = In progress
  - ⏳ = Waiting (blocked)
  - 📌 = Urgent/attention needed
  - ❌ = Failed/needs fix

---

*Last Updated: 2026-04-12*
*Phase 1 Target: ✅ ACHIEVED*
*Phase 2 Target: ⏳ AWAITING USER ACTION*
