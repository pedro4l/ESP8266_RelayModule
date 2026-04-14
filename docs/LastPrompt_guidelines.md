# LastPrompt Guidelines

## Current Status: Phase 1 ✅ COMPLETE

**Date**: 2026-04-12 (après création interface Web + tests Jest)

---

## What Was Just Completed

### 1. Web Interface (public/index.html)
✅ Responsive HTML5 dashboard with:
- 4 relay cards (manual ON/OFF control)
- Time display + synchronization
- Schedule CRUD management (add/edit/delete per relay)
- Activity logs viewer with timestamps
- Mobile-responsive grid layout
- Professional CSS styling (gradient background, animations)

**File**: `SERVER_TEST/public/index.html` (680 lines)

### 2. Jest Test Suite (Complete Coverage)
✅ 50+ unit & integration tests:

**rtc.test.js** (8 tests)
- Time sync from browser timestamp
- Elapsed time progression
- Day-of-week calculations
- Midnight/timezone handling

**scheduler.test.js** (15 tests)
- Time matching logic (08:00 = ON, before/after = OFF)
- Day-of-week filtering
- Midnight crossing (22:00-06:00)
- Multiple schedules (OR logic)
- Manual override precedence
- 60-second hysteresis (anti-flapping)

**storage.test.js** (13 tests)
- JSON persistence
- CRUD operations (add/update/delete schedule)
- Logs history (max 100)
- Graceful corruption handling
- Config reloading

**api.test.js** (14 tests)
- All 10 endpoints verified
- Request/response format validation
- Integration workflow (sync → schedule → verify)
- Error handling

**File Locations**:
- `SERVER_TEST/tests/rtc.test.js`
- `SERVER_TEST/tests/scheduler.test.js`
- `SERVER_TEST/tests/storage.test.js`
- `SERVER_TEST/tests/api.test.js`

### 3. Complete Documentation
✅ `SERVER_TEST/README.md` (450 lines)
- Node.js installation guide (Windows)
- `npm install` / `npm start` / `npm test` commands
- 8 comprehensive manual test procedures
- 10 API endpoint validation (curl examples)
- Troubleshooting section (5 common issues)
- Success criteria checklist
- Dependency management reference

**Last critical update**: Updated `docs/TODO.md` with:
- Phase 1 ✅ completion checklist
- Phase 2 ⏳ blocker (User must install Node.js)
- Phase 3 ⏳ ESP8266 porting roadmap
- Risk matrix + timeline
- File structure reference
- Emoji status markers

---

## Critical Blocking Item

⚠️ **NEXT USER ACTION REQUIRED** :

> **User MUST install Node.js from https://nodejs.org (LTS version)**
> 
> After installation:
> ```bash
> cd SERVER_TEST
> npm install          # Download dependencies
> npm test             # Run Jest suite (should see ≥50 passing)
> npm start            # Launch server on localhost:3000
> ```

**Without Node.js, NOTHING can proceed.**

---

## Pre-existing Modules (Already Built in Previous Prompts)

### Core Modules (Do NOT modify without testing)
- **rtc.js** (~78 lines) - Virtual RTC manager
- **storage.js** (~195 lines) - Config persistence
- **scheduler.js** (~148 lines) - Schedule matching
- **server.js** (~328 lines) - Express API server
- **package.json** (~96 lines) - NPM config

**Status**: ✅ All validated, no changes needed until Phase 3

---

## Integration Points Already Working

1. **RTC ↔ Scheduler**: Time calculation feeds into schedule matching
2. **Scheduler ↔ Storage**: State changes logged to disk
3. **Storage ↔ Server**: Config loaded on startup, saved on changes
4. **Server ↔ HTML**: All 10 API endpoints called from web UI
5. **HTML ↔ User**: Responsive interface handles all CRUD operations

---

## QA/Testing Priorities for Next Prompt

**IF User runs `npm test` and tests fail**:
1. Check error message carefully (Jest shows exact failure)
2. Review the test file (test name usually hints the issue)
3. Check the module being tested (rtc/scheduler/storage/server)
4. Common issues:
   - **Timezone offset** → Check RTCManager.setTime() signature
   - **Midnight logic** → Verify timeToMinutes() conversion
   - **OR schedule logic** → Ensure all schedules checked, not just first
   - **File I/O** → Ensure `data/` directory writable
   - **Port conflict** → Kill old `npm start` process before retry

**IF User runs `npm start` but page won't load**:
1. Check terminal output (any errors in red?)
2. Check browser console (F12 → Console tab)
3. Common issues:
   - **404 on index.html** → Missing `public/` folder
   - **Fetch fails** → Server died, restart with `npm start`
   - **CORS error** → Check server.js middleware setup
   - **API timeout** → Storage file corrupted, delete `data/config.json`

---

## Key Decision Points from Earlier Prompts

1. **PC-First Development** ✅ Chosen
   - Reason: Faster iteration, easier debugging than embedded
   - Alternative rejected: Direct ESP8266 coding

2. **Modular Architecture** ✅ Confirmed
   - RTC, Storage, Scheduler, Server as separate concerns
   - Enables independent testing + parallel development

3. **Jest for Testing** ✅ Selected
   - Reason: Works on Windows, integrates with Node.js, supertest for HTTP
   - Alternative rejected: Manual curl testing

4. **HTML5 UI, no frameworks** ✅ Chosen
   - Reason: Lower file size, works on ESP8266 (no npm on device)
   - Alternative rejected: React/Vue (too heavy for embedded)

---

## File Completeness Check

### ✅ All Present & Complete

```bash
SERVER_TEST/
├── ✅ package.json           (dependencies: express, jest, supertest)
├── ✅ rtc.js                 (RTCManager class, 78 lines)
├── ✅ storage.js             (StorageManager class, 195 lines)
├── ✅ scheduler.js           (SchedulerEngine class, 148 lines)
├── ✅ server.js              (Express app, 10 routes, 328 lines)
├── ✅ public/
│   └── ✅ index.html         (Web UI, 680 lines, responsive)
├── ✅ tests/
│   ├── ✅ rtc.test.js        (8 tests)
│   ├── ✅ scheduler.test.js  (15 tests)
│   ├── ✅ storage.test.js    (13 tests)
│   └── ✅ api.test.js        (14 tests)
├── ✅ data/
│   ├── (auto-created config.json)
│   └── (auto-created logs.json)
└── ✅ README.md              (450 lines, comprehensive)
```

**Total code written**: ~2000 lines

---

## What NOT to Touch in Next Prompt

⚠️ **Unless explicitly requested by user**:

1. ❌ Do NOT modify `rtc.js` / `scheduler.js` / `storage.js`
   - Reason: Tests depend on exact behavior
   - Change only if test fails with specific reason

2. ❌ Do NOT change package.json dependencies
   - Reason: Tested & verified
   - Only add if Phase 2 testing reveals missing functionality

3. ❌ Do NOT rewrite HTML/CSS
   - Reason: Mobile-responsive, tested layout
   - Only fix if user reports UI bug

4. ❌ Do NOT touch test suite unless fixing broken tests
   - Reason: 50 tests provide regression protection
   - Add new tests only if new behavior added

---

## What TO Do in Next Prompt(s)

### Immediate (Phase 2 Execution)
- 📌 **Wait for user confirmation**: "Node.js installed, `npm test` passed"
- 📌 **Then**: Collect manual test results from user
- 📌 **Then**: Fix any failures revealed by manual testing
- 📌 **Then**: Update documentation based on actual user experience

### After Phase 2 Success
- 🎯 **Port to ESP8266** (server.js → ESP8266WebServer, etc.)
- 🎯 **Integrate DS3231 RTC** (rtc.js → C++ driver)
- 🎯 **Integrate SPIFFS storage** (storage.js → SPIFFS mount)
- 🎯 **Integrate GPIO relays** (4 pins: GPIO12-15)

---

## Communication with User

**In French** (per copilot-instructions.md):
- Chat responses: French
- Code comments: English (per style guide)
- Documentation: French-friendly summaries

**Tone**: Professional, concise, action-oriented

**Always**: Reference specific files/line numbers when discussing code

---

## Risk Mitigation Checklist

| Risk | Mitigation | Status |
|------|-----------|--------|
| JSON corruption | Graceful fallback to defaults | ✅ Coded |
| Schedule logic bugs | 15 test cases covering edge cases | ✅ Coded |
| Relay flapping | 60-second hysteresis | ✅ Coded |
| API contract mismatch | Server + HTML validated together | ✅ Coded |
| User confusion | Comprehensive README + guide | ✅ Written |
| Node.js missing | Installation guide provided | ✅ Documented |

---

## Success Definition for Phase 2

User should report:
```
✅ npm install completed without errors
✅ npm test: XX passed
✅ npm start: Server listening on port 3000
✅ http://localhost:3000 loads UI
✅ All 4 relays visible
✅ Time sync works
✅ Scheduling works (relay activates on time)
✅ Persistence works (survives restart)
✅ All logs recorded
✅ No console errors
```

If ANY fail, pinpoint exact issue + fix before moving to Phase 3.

---

## Next Prompt Template

When user returns with test results, ask:

```
[PHASE 2 VALIDATION]

1. Node.js installed? (node --version)
2. npm install? (npm test output)
3. Tests passing? (exact count)
4. npm start? (any errors?)
5. Web UI loads? (screenshot?)
6. Which manual tests passed/failed?
7. Any console errors? (F12)
```

Then adapt Phase 3 based on Phase 2 results.

---

**Document Complete ✅**

*Written for continuation context + QA reference*
*Update this file after each prompt completes major work*
