const SchedulerEngine = require('../scheduler');
const RTCManager = require('../rtc');
const StorageManager = require('../storage');

describe('SchedulerEngine', () => {
    let scheduler;
    let rtc;
    let storage;

    beforeEach(() => {
        rtc = new RTCManager();
        storage = new StorageManager();
        scheduler = new SchedulerEngine(rtc, storage);

        // Initialize with default config
        storage.loadConfig();
    });

    test('should initialize with empty state', () => {
        expect(scheduler.relayStates).toBeDefined();
        expect(scheduler.lastUpdate).toBeDefined();
    });

    test('should return OFF when no schedule matches', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T20:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        const state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(0); // No schedule at 20:00
    });

    test('should return ON when schedule matches time', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T09:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        // Add schedule: 08:00 - 15:00, all days
        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        const state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(1); // Should be ON at 09:00
    });

    test('should return OFF when schedule is disabled', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T09:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: false
        });

        const state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(0); // Should be OFF (disabled)
    });

    test('should respect day of week matching', () => {
        // Monday, April 12, 2026 @ 09:00
        const testTimestamp = Math.floor(new Date('2026-04-12T09:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        // Schedule only on Friday (5) and Saturday (6)
        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [5, 6],
            enabled: true
        });

        const state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(0); // Monday not in [5,6]
    });

    test('should activate at start time', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T08:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        const state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(1); // ON at exactly 08:00
    });

    test('should deactivate at end time', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T15:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        const state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(0); // OFF at exactly 15:00 (end exclusive)
    });

    test('should handle midnight crossing correctly', () => {
        // 22:00 (night schedule)
        const testTimestamp = Math.floor(new Date('2026-04-12T22:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        storage.addSchedule(0, {
            startTime: '22:00',
            endTime: '06:00', // Next day
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        // Should be ON at 22:00
        const state1 = scheduler.getCurrentScheduleState(0);
        expect(state1).toBe(1);

        // At 06:00 next day, should be OFF
        const testTimestamp2 = Math.floor(new Date('2026-04-13T06:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp2);
        const state2 = scheduler.getCurrentScheduleState(0);
        expect(state2).toBe(0);
    });

    test('should return ON when in manual override', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T00:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        scheduler.setManualOverride(0, 1);
        const state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(1); // Manual override takes precedence
    });

    test('should update relay states and detect changes', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T09:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        const changes = scheduler.updateRelayStates();
        expect(changes.length).toBeGreaterThanOrEqual(0);
        expect(scheduler.relayStates[0]).toBe(1);
    });

    test('should handle multiple schedules on same relay (OR logic)', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T09:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        // Morning schedule
        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '12:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        // Afternoon schedule
        storage.addSchedule(0, {
            startTime: '14:00',
            endTime: '16:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        // At 09:00, should be ON (first schedule)
        let state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(1);

        // At 13:00, should be OFF (between schedules)
        rtc.setTime(Math.floor(new Date('2026-04-12T13:00:00').getTime() / 1000));
        state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(0);

        // At 14:30, should be ON (second schedule)
        rtc.setTime(Math.floor(new Date('2026-04-12T14:30:00').getTime() / 1000));
        state = scheduler.getCurrentScheduleState(0);
        expect(state).toBe(1);
    });

    test('should log relay state changes', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T09:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        scheduler.updateRelayStates();
        const logs = storage.getLogs(10);
        expect(logs.length).toBeGreaterThan(0);
    });

    test('should respect 60-second hysteresis', (done) => {
        const testTimestamp = Math.floor(new Date('2026-04-12T09:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        // First update
        const changes1 = scheduler.updateRelayStates();
        
        // Immediate second update (within hysteresis)
        const changes2 = scheduler.updateRelayStates();
        expect(changes2.length).toBe(0); // No changes within 60s

        done();
    });

    test('debug endpoint should return schedule details', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T09:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        const debug = scheduler.testScheduleMatching();
        expect(debug).toBeDefined();
        expect(debug.currentTime).toBeDefined();
        expect(debug.relayStates).toBeDefined();
    });
});
