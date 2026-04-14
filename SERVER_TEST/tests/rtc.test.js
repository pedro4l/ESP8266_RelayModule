const RTCManager = require('../rtc');

describe('RTCManager', () => {
    let rtc;

    beforeEach(() => {
        rtc = new RTCManager();
    });

    test('should initialize with boot time', () => {
        expect(rtc.bootTime).toBeDefined();
        expect(rtc.syncedAt).toBeNull();
    });

    test('should sync time from browser timestamp', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T14:30:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        expect(rtc.syncedAt).toBeDefined();
        const time = rtc.getTime();
        expect(time.timestamp).toBeCloseTo(testTimestamp, -1);
    });

    test('should advance time based on elapsed time', (done) => {
        const testTimestamp = Math.floor(new Date('2026-04-12T14:30:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        const time1 = rtc.getTime();

        setTimeout(() => {
            const time2 = rtc.getTime();
            expect(time2.timestamp).toBeGreaterThan(time1.timestamp);
            done();
        }, 1100); // Wait 1.1 seconds
    });

    test('should format time correctly', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T14:30:25').getTime() / 1000);
        rtc.setTime(testTimestamp);

        const time = rtc.getTime();
        expect(time.formatted).toMatch(/2026-04-12T14:30/);
    });

    test('should return correct schedule time format', () => {
        const testTimestamp = Math.floor(new Date('2026-04-12T14:30:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        const scheduleTime = rtc.getScheduleTime();
        expect(scheduleTime.hours).toBe(14);
        expect(scheduleTime.minutes).toBe(30);
        expect(scheduleTime.dayOfWeek).toBeDefined();
        expect(scheduleTime.dayOfWeek).toBeGreaterThanOrEqual(0);
        expect(scheduleTime.dayOfWeek).toBeLessThan(7);
    });

    test('should handle midnight correctly', () => {
        const testTimestamp = Math.floor(new Date('2026-04-13T00:00:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        const scheduleTime = rtc.getScheduleTime();
        expect(scheduleTime.hours).toBe(0);
        expect(scheduleTime.minutes).toBe(0);
    });

    test('should handle day of week correctly', () => {
        // Monday, April 12, 2026
        const testTimestamp = Math.floor(new Date('2026-04-12T14:30:00').getTime() / 1000);
        rtc.setTime(testTimestamp);

        const scheduleTime = rtc.getScheduleTime();
        expect(scheduleTime.dayOfWeek).toBe(0); // Sunday=0, Monday=1... but JS uses 0=Sunday
    });

    test('should handle timezone offset', () => {
        const baseTimestamp = Math.floor(new Date('2026-04-12T14:30:00Z').getTime() / 1000);
        rtc.setTime(baseTimestamp, 2); // UTC+2

        const scheduleTime = rtc.getScheduleTime();
        expect(scheduleTime.hours).toBeGreaterThanOrEqual(0);
        expect(scheduleTime.hours).toBeLessThan(24);
    });
});
