const request = require('supertest');
const fs = require('fs');
const path = require('path');

describe('REST API Endpoints', () => {
    let app;
    const testDataDir = path.join(__dirname, '../data');

    beforeAll(() => {
        // Clean up before tests
        if (fs.existsSync(path.join(testDataDir, 'config.json'))) {
            fs.unlinkSync(path.join(testDataDir, 'config.json'));
        }
        if (fs.existsSync(path.join(testDataDir, 'logs.json'))) {
            fs.unlinkSync(path.join(testDataDir, 'logs.json'));
        }

        app = require('../server');
    });

    afterAll(() => {
        // Clean up after tests
        if (fs.existsSync(path.join(testDataDir, 'config.json'))) {
            fs.unlinkSync(path.join(testDataDir, 'config.json'));
        }
        if (fs.existsSync(path.join(testDataDir, 'logs.json'))) {
            fs.unlinkSync(path.join(testDataDir, 'logs.json'));
        }
    });

    describe('GET /api/config', () => {
        test('should return full configuration', async () => {
            const res = await request(app)
                .get('/api/config')
                .expect('Content-Type', /json/)
                .expect(200);

            expect(res.body.success).toBe(true);
            expect(res.body.data.relays).toBeDefined();
            expect(res.body.data.relays.length).toBe(4);
        });

        test('should include all relay properties', async () => {
            const res = await request(app).get('/api/config');

            const relay = res.body.data.relays[0];
            expect(relay.id).toBeDefined();
            expect(relay.name).toBeDefined();
            expect(relay.pin).toBeDefined();
            expect(relay.schedules).toBeInstanceOf(Array);
            expect(relay.manualState).toBeDefined();
        });
    });

    describe('POST /api/time', () => {
        test('should sync time from browser', async () => {
            const timestamp = Math.floor(new Date('2026-04-12T10:30:00').getTime() / 1000);

            const res = await request(app)
                .post('/api/time')
                .send({ timestamp })
                .expect('Content-Type', /json/)
                .expect(200);

            expect(res.body.success).toBe(true);
        });

        test('should accept timezone parameter', async () => {
            const timestamp = Math.floor(new Date('2026-04-12T10:30:00').getTime() / 1000);

            const res = await request(app)
                .post('/api/time')
                .send({ timestamp, timezone: 2 })
                .expect(200);

            expect(res.body.success).toBe(true);
        });
    });

    describe('GET /api/time', () => {
        test('should return current time', async () => {
            const res = await request(app)
                .get('/api/time')
                .expect('Content-Type', /json/)
                .expect(200);

            expect(res.body.success).toBe(true);
            expect(res.body.data.timestamp).toBeDefined();
            expect(res.body.data.formatted).toBeDefined();
        });
    });

    describe('GET /api/relay/:id/status', () => {
        test('should return relay status', async () => {
            const res = await request(app)
                .get('/api/relay/0/status')
                .expect('Content-Type', /json/)
                .expect(200);

            expect(res.body.success).toBe(true);
            expect(res.body.data.relayId).toBe(0);
            expect(res.body.data.state).toBeDefined();
        });

        test('should return error for invalid relay ID', async () => {
            const res = await request(app)
                .get('/api/relay/99/status')
                .expect('Content-Type', /json/)
                .expect(400);

            expect(res.body.success).toBe(false);
        });
    });

    describe('POST /api/relay/:id/set', () => {
        test('should set relay to ON', async () => {
            const res = await request(app)
                .post('/api/relay/0/set')
                .send({ state: 1 })
                .expect('Content-Type', /json/)
                .expect(200);

            expect(res.body.success).toBe(true);
            expect(res.body.data.relayId).toBe(0);
            expect(res.body.data.state).toBe(1);
        });

        test('should set relay to OFF', async () => {
            const res = await request(app)
                .post('/api/relay/0/set')
                .send({ state: 0 })
                .expect(200);

            expect(res.body.success).toBe(true);
            expect(res.body.data.state).toBe(0);
        });

        test('should persist state across requests', async () => {
            await request(app)
                .post('/api/relay/1/set')
                .send({ state: 1 });

            const res = await request(app).get('/api/relay/1/status');
            expect(res.body.data.state).toBe(1);
        });
    });

    describe('POST /api/relay/:id/schedule', () => {
        test('should add schedule', async () => {
            const res = await request(app)
                .post('/api/relay/0/schedule')
                .send({
                    startTime: '08:00',
                    endTime: '15:00',
                    daysOfWeek: [0,1,2,3,4,5,6],
                    enabled: true
                })
                .expect(200);

            expect(res.body.success).toBe(true);
            expect(res.body.data.scheduleId).toBeDefined();
        });

        test('should validate start/end times', async () => {
            const res = await request(app)
                .post('/api/relay/0/schedule')
                .send({
                    startTime: '15:00',
                    endTime: '08:00', // End before start (invalid)
                    daysOfWeek: [0,1,2,3,4,5,6],
                    enabled: true
                })
                .expect(400);

            expect(res.body.success).toBe(false);
        });

        test('should persist schedule to config', async () => {
            const addRes = await request(app)
                .post('/api/relay/0/schedule')
                .send({
                    startTime: '08:00',
                    endTime: '15:00',
                    daysOfWeek: [0,1,2,3,4,5,6],
                    enabled: true
                });

            const configRes = await request(app).get('/api/config');
            const schedules = configRes.body.data.relays[0].schedules;
            expect(schedules.length).toBeGreaterThan(0);
        });
    });

    describe('PUT /api/relay/:id/schedule/:scheduleId', () => {
        test('should update existing schedule', async () => {
            const addRes = await request(app)
                .post('/api/relay/0/schedule')
                .send({
                    startTime: '08:00',
                    endTime: '15:00',
                    daysOfWeek: [0,1,2,3,4,5,6],
                    enabled: true
                });

            const scheduleId = addRes.body.data.scheduleId;

            const updateRes = await request(app)
                .put(`/api/relay/0/schedule/${scheduleId}`)
                .send({
                    startTime: '09:00',
                    endTime: '16:00'
                })
                .expect(200);

            expect(updateRes.body.success).toBe(true);
        });

        test('should return error for non-existent schedule', async () => {
            const res = await request(app)
                .put('/api/relay/0/schedule/999')
                .send({
                    startTime: '09:00',
                    endTime: '16:00'
                })
                .expect(400);

            expect(res.body.success).toBe(false);
        });
    });

    describe('DELETE /api/relay/:id/schedule/:scheduleId', () => {
        test('should delete schedule', async () => {
            const addRes = await request(app)
                .post('/api/relay/0/schedule')
                .send({
                    startTime: '08:00',
                    endTime: '15:00',
                    daysOfWeek: [0,1,2,3,4,5,6],
                    enabled: true
                });

            const scheduleId = addRes.body.data.scheduleId;

            const deleteRes = await request(app)
                .delete(`/api/relay/0/schedule/${scheduleId}`)
                .expect(200);

            expect(deleteRes.body.success).toBe(true);
        });

        test('should verify schedule is deleted', async () => {
            const addRes = await request(app)
                .post('/api/relay/0/schedule')
                .send({
                    startTime: '08:00',
                    endTime: '15:00',
                    daysOfWeek: [0,1,2,3,4,5,6],
                    enabled: true
                });

            const scheduleId = addRes.body.data.scheduleId;
            await request(app).delete(`/api/relay/0/schedule/${scheduleId}`);

            const configRes = await request(app).get('/api/config');
            const schedules = configRes.body.data.relays[0].schedules;
            const deleted = schedules.find(s => s.scheduleId === scheduleId);
            expect(deleted).toBeUndefined();
        });
    });

    describe('GET /api/logs', () => {
        test('should return logs', async () => {
            const res = await request(app)
                .get('/api/logs')
                .expect('Content-Type', /json/)
                .expect(200);

            expect(res.body.success).toBe(true);
            expect(res.body.data.logs).toBeInstanceOf(Array);
        });

        test('should support limit parameter', async () => {
            const res = await request(app)
                .get('/api/logs?limit=5')
                .expect(200);

            expect(res.body.data.logs.length).toBeLessThanOrEqual(5);
        });
    });

    describe('GET /api/debug/schedule-matching', () => {
        test('should return debug information', async () => {
            const res = await request(app)
                .get('/api/debug/schedule-matching')
                .expect(200);

            expect(res.body.currentTime).toBeDefined();
            expect(res.body.relayStates).toBeDefined();
        });
    });

    describe('GET / (serve index.html)', () => {
        test('should serve index.html', async () => {
            const res = await request(app)
                .get('/')
                .expect('Content-Type', /html/)
                .expect(200);

            expect(res.text).toContain('Relay Control');
        });
    });

    describe('Integration: Full workflow', () => {
        test('should execute complete control flow', async () => {
            // 1. Sync time
            let timestamp = Math.floor(new Date('2026-04-12T09:00:00').getTime() / 1000);
            await request(app)
                .post('/api/time')
                .send({ timestamp });

            // 2. Add schedule
            const addRes = await request(app)
                .post('/api/relay/0/schedule')
                .send({
                    startTime: '08:00',
                    endTime: '15:00',
                    daysOfWeek: [0,1,2,3,4,5,6],
                    enabled: true
                });

            // 3. Verify relay is ON (matches schedule)
            const statusRes = await request(app).get('/api/relay/0/status');
            expect(statusRes.body.data.state).toBe(1);

            // 4. Change time to outside schedule
            timestamp = Math.floor(new Date('2026-04-12T20:00:00').getTime() / 1000);
            await request(app)
                .post('/api/time')
                .send({ timestamp });

            // 5. Check relay is OFF
            const status2Res = await request(app).get('/api/relay/0/status');
            expect(status2Res.body.data.state).toBe(0);

            // 6. Manual override to ON
            await request(app)
                .post('/api/relay/0/set')
                .send({ state: 1 });

            const status3Res = await request(app).get('/api/relay/0/status');
            expect(status3Res.body.data.state).toBe(1);

            // 7. Check logs
            const logsRes = await request(app).get('/api/logs');
            expect(logsRes.body.data.logs.length).toBeGreaterThan(0);
        });
    });
});
