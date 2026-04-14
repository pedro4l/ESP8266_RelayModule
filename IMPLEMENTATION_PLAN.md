# Implementation Plan - ESP8266 Relay Module

## Phase 1: Development Strategy

### Approach
1. **Develop on PC first** (Node.js server) to validate:
   - API endpoints
   - Scheduling logic
   - SPIFFS-like storage (file-based JSON)
   - UI/UX before ESP8266 constraints

2. **Then port to ESP8266** with:
   - DS3231 I2C driver
   - SPIFFS instead of files
   - Compact code, no external dependencies

### Benefits
- Fast iteration & debugging
- Full test suite before embedded
- Can test with full browser dev tools
- Easier to validate specs

---

## Project Structure

```
ESP8266_RelayModule/
├── SPECS.md                          # This documentation
├── IMPLEMENTATION_PLAN.md            # This file
├── platformio.ini                    # ESP config
├── 
├── src/
│   ├── main.cpp                      # ESP8266 main
│   ├── rtc_manager.h/cpp             # DS3231 I2C
│   ├── storage_manager.h/cpp         # SPIFFS JSON
│   ├── scheduler_engine.h/cpp        # Schedule logic
│   ├── web_api.h/cpp                 # REST endpoints
│   └── web_ui.h/cpp                  # HTML embedded
│
├── test/
│   ├── test_scheduler_logic.cpp      # Schedule matching
│   ├── test_storage.cpp              # Config load/save
│   ├── test_api_endpoints.cpp        # API validation
│   └── test_integration.cpp          # Full flow
│
├── SERVER_TEST/                      # PC test server (Node.js)
│   ├── package.json
│   ├── server.js                     # Express server
│   ├── storage.js                    # File-based config
│   ├── scheduler.js                  # Schedule engine
│   ├── rtc.js                        # Virtual RTC
│   ├── public/
│   │   └── index.html                # Same UI as ESP
│   └── tests/
│       └── api.test.js               # API validation
│
└── README.md
```

---

## Phase 1a: PC Server Implementation (Week 1)

### Why: Fast validation, easier debugging, full test suite

### Deliverables
- [ ] Node.js Express server on `http://localhost:3000`
- [ ] Same API endpoints as ESP8266
- [ ] File-based JSON storage (emulates SPIFFS)
- [ ] Virtual RTC (in-memory time)
- [ ] Identical web UI (no ESP limitations)
- [ ] 100% spec compliance
- [ ] Jest test suite

### Tasks
1. **Setup Node.js project**
   ```bash
   npm init -y
   npm install express multer compression cors
   npm install --save-dev jest supertest
   ```

2. **Implement core modules** (Node.js versions)
   - `rtc.js` - in-memory time management
   - `storage.js` - file-based JSON I/O
   - `scheduler.js` - schedule matching logic
   - `server.js` - Express server + API routes

3. **Web UI** (same as ESP)
   - Responsive design
   - Fetch API calls to `/api/*`
   - Real-time state updates
   - Schedule management

4. **Test suite**
   - All 10 API endpoints
   - Schedule logic (edge cases)
   - Config persistence
   - Time sync flow

### Success Criteria
- ✅ All 10 APIs working
- ✅ All tests passing
- ✅ Web UI fully functional
- ✅ 24-hour schedule cycle validated
- ✅ Config survives restart

---

## Phase 1b: API Validation on PC

### Before porting to ESP8266, validate:

| Test | Method | Expected |
|------|--------|----------|
| Get config | GET /api/config | Returns all 4 relays |
| Set time | POST /api/time | DS3231 updated |
| Get time | GET /api/time | Accurate to second |
| Manual toggle | POST /api/relay/0/set | GPIO12 changes immediately |
| Add schedule | POST /api/relay/0/schedule | Returns scheduleId |
| Schedule execution | Wait 24h | Relay activates at correct time |
| Config save | Restart server | Config loaded, not default |
| Concurrent requests | 5 requests/sec | No race conditions |
| Large config | 100+ schedules | SPIFFS can handle |
| Time persistence | Reboot | RTC still has correct time |

---

## Phase 2: ESP8266 Implementation (Week 2)

### Once PC validation complete, port to ESP8266

### Hardware Setup
```
ESP8266    DS3231
GPIO4 ---- SDA (data)
GPIO5 ---- SCL (clock)
GND ------- GND
3.3V ------ VCC
```

### Code Differences from PC
| Feature | PC (Node.js) | ESP8266 |
|---------|------------|---------|
| Storage | `fs` module | SPIFFS library |
| I2C | Simulated | Real DS3231 |
| Web server | Express | ESP8266WebServer |
| JSON | `JSON.parse()` | ArduinoJson |
| Memory | 512MB+ | 80KB |
| Async | Asyncio | Callbacks/sync |

### Libraries Needed
```
ESP8266WiFi
ESP8266WebServer
SPIFFS (built-in)
ArduinoJson           # JSON parsing
RTClib                # DS3231 driver
Wire                  # I2C bus
```

### Deliverables
- [ ] SPIFFS file system mount
- [ ] DS3231 initialization
- [ ] All APIs functional on ESP
- [ ] Web UI loads from flash
- [ ] Tests adapted for platform

---

## Phase 3: Integration Testing (Week 3)

### Full system validation

### Hardware Tests
- [ ] All 4 relays GPIO12-15 controllable
- [ ] DS3231 accurate (±1 min/week)
- [ ] WiFi stable, reconnects after drop
- [ ] SPIFFS survives 100+ writes

### Schedule Tests
- [ ] 24-hour cycle accurate
- [ ] Multiple schedules per relay
- [ ] Enable/disable toggles
- [ ] Delete schedule removes entry
- [ ] Day-of-week matching correct

### API Tests
- [ ] All 10 endpoints pass
- [ ] Error handling (invalid input)
- [ ] Rate limiting (if needed)
- [ ] Memory stable under load

### UI Tests
- [ ] Mobile responsive (320px+)
- [ ] Real-time updates (WebSocket or polling)
- [ ] All buttons/inputs work
- [ ] Time picker intuitive
- [ ] Logs auto-scroll

---

## Immediate Next Steps

1. **Confirm approach**: PC server first, then ESP8266?
2. **Setup PC dev environment**: Node.js ready?
3. **Time estimate**: Want realistic schedule?
4. **Mock hardware**: Can test full flow on PC?

---

## Dependencies & Tools

### PC Development
- Node.js 18+
- npm / yarn
- VS Code
- Postman (API testing)
- Git

### ESP8266 Development  
- PlatformIO (already have)
- Arduino IDE (optional)
- DS3231 module (hardware)
- USB serial (for debug)

---

## Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|-----------|
| SPIFFS corruption | High | Backup config, recovery logic |
| RTC sync accuracy | Medium | Periodic resync from browser |
| Memory overflow | High | Compress JSON, test limits |
| WiFi instability | Medium | Auto-reconnect, config cache |
| Time zone handling | Low | Store as offset, simple |
| Concurrent requests | Low | Queue requests, single-threaded |

---

## Timeline

```
Week 1 (PC Server)
  Day 1-2: Node.js setup + modules
  Day 3-4: API endpoints + UI
  Day 5: Tests + validation

Week 2 (ESP8266)
  Day 1-2: Port core code
  Day 3-4: Hardware integration
  Day 5: API validation on HW

Week 3 (Polish)
  Day 1-2: Full system testing
  Day 3-4: Bug fixes
  Day 5: Documentation + release

**Estimated Total**: 15 days
```

---

## Ready? Let's Go 🚀

Next step: Start with **PC server implementation**.

Questions before we proceed?

---
**Document Status**: READY FOR IMPLEMENTATION
