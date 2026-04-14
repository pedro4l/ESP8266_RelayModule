const StorageManager = require('../storage');
const fs = require('fs');
const path = require('path');

describe('StorageManager', () => {
    let storage;
    const testDataDir = path.join(__dirname, '../data');

    beforeEach(() => {
        storage = new StorageManager();
        // Clean up before each test
        if (fs.existsSync(path.join(testDataDir, 'config.json'))) {
            fs.unlinkSync(path.join(testDataDir, 'config.json'));
        }
        if (fs.existsSync(path.join(testDataDir, 'logs.json'))) {
            fs.unlinkSync(path.join(testDataDir, 'logs.json'));
        }
    });

    afterAll(() => {
        // Clean up after all tests
        if (fs.existsSync(path.join(testDataDir, 'config.json'))) {
            fs.unlinkSync(path.join(testDataDir, 'config.json'));
        }
        if (fs.existsSync(path.join(testDataDir, 'logs.json'))) {
            fs.unlinkSync(path.join(testDataDir, 'logs.json'));
        }
    });

    test('should load default config if file does not exist', () => {
        const config = storage.loadConfig();
        expect(config).toBeDefined();
        expect(config.relays).toBeDefined();
        expect(config.relays.length).toBe(4);
    });

    test('should have 4 relays with correct GPIO pins', () => {
        const config = storage.loadConfig();
        expect(config.relays[0].pin).toBe(12);
        expect(config.relays[1].pin).toBe(13);
        expect(config.relays[2].pin).toBe(14);
        expect(config.relays[3].pin).toBe(15);
    });

    test('should persist config to disk', () => {
        const config = storage.loadConfig();
        storage.saveConfig(config);
        expect(fs.existsSync(path.join(testDataDir, 'config.json'))).toBe(true);
    });

    test('should load persisted config from disk', () => {
        const config1 = storage.loadConfig();
        config1.relays[0].name = 'Custom Relay';
        storage.saveConfig(config1);

        // Create new storage instance to verify persistence
        const storage2 = new StorageManager();
        const config2 = storage2.loadConfig();
        expect(config2.relays[0].name).toBe('Custom Relay');
    });

    test('should add schedule to relay', () => {
        const config = storage.loadConfig();
        const scheduleId = storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        expect(scheduleId).toBeDefined();
        const updated = storage.loadConfig();
        const schedule = updated.relays[0].schedules.find(s => s.scheduleId === scheduleId);
        expect(schedule).toBeDefined();
        expect(schedule.startTime).toBe('08:00');
        expect(schedule.endTime).toBe('15:00');
    });

    test('should update existing schedule', () => {
        const config = storage.loadConfig();
        const scheduleId = storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        storage.updateSchedule(0, scheduleId, {
            startTime: '09:00',
            endTime: '16:00'
        });

        const updated = storage.loadConfig();
        const schedule = updated.relays[0].schedules.find(s => s.scheduleId === scheduleId);
        expect(schedule.startTime).toBe('09:00');
        expect(schedule.endTime).toBe('16:00');
    });

    test('should delete schedule', () => {
        const config = storage.loadConfig();
        const scheduleId = storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '15:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        storage.deleteSchedule(0, scheduleId);

        const updated = storage.loadConfig();
        const schedule = updated.relays[0].schedules.find(s => s.scheduleId === scheduleId);
        expect(schedule).toBeUndefined();
    });

    test('should add log entry', () => {
        storage.addLog(0, 'ON', 'schedule');
        const logs = storage.getLogs(10);
        expect(logs.length).toBeGreaterThan(0);
        expect(logs[0].relay).toBe(0);
        expect(logs[0].action).toBe('ON');
        expect(logs[0].source).toBe('schedule');
    });

    test('should maintain log history', () => {
        for (let i = 0; i < 5; i++) {
            storage.addLog(0, 'ON', 'schedule');
        }

        const logs = storage.getLogs(10);
        expect(logs.length).toBe(5);
    });

    test('should limit logs to most recent N entries', () => {
        for (let i = 0; i < 120; i++) {
            storage.addLog(i % 4, i % 2 === 0 ? 'ON' : 'OFF', 'test');
        }

        const logs = storage.getLogs(100);
        expect(logs.length).toBeLessThanOrEqual(100);
    });

    test('should support multiple schedules per relay', () => {
        storage.addSchedule(0, {
            startTime: '08:00',
            endTime: '12:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        storage.addSchedule(0, {
            startTime: '14:00',
            endTime: '18:00',
            daysOfWeek: [0,1,2,3,4,5,6],
            enabled: true
        });

        const config = storage.loadConfig();
        expect(config.relays[0].schedules.length).toBe(2);
    });

    test('should handle manual override state', () => {
        const config = storage.loadConfig();
        config.relays[0].manualState = 1;
        storage.saveConfig(config);

        const updated = storage.loadConfig();
        expect(updated.relays[0].manualState).toBe(1);
    });

    test('should handle config file corruption gracefully', () => {
        // Write invalid JSON
        const configPath = path.join(testDataDir, 'config.json');
        if (!fs.existsSync(testDataDir)) {
            fs.mkdirSync(testDataDir, { recursive: true });
        }
        fs.writeFileSync(configPath, 'invalid json {');

        // Should fall back to default config
        const config = storage.loadConfig();
        expect(config.relays.length).toBe(4);
    });

    test('should persist relays array with all properties', () => {
        const config = storage.loadConfig();
        storage.saveConfig(config);

        const updated = storage.loadConfig();
        expect(updated.relays.length).toBe(4);
        updated.relays.forEach((relay, idx) => {
            expect(relay.id).toBe(idx);
            expect(relay.name).toBeDefined();
            expect(relay.pin).toBeDefined();
            expect(relay.schedules).toBeInstanceOf(Array);
            expect(relay.manualState).toBeDefined();
        });
    });

    test('clearLogs should remove all log entries', () => {
        for (let i = 0; i < 5; i++) {
            storage.addLog(0, i % 2 === 0 ? 'ON' : 'OFF', 'test');
        }

        storage.clearLogs();
        const logs = storage.getLogs(10);
        expect(logs.length).toBe(0);
    });
});
