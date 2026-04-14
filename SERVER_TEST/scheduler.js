/**
 * Scheduler Engine - Time-based relay scheduling
 */

class SchedulerEngine {
  constructor(rtcManager, storageManager) {
    this.rtc = rtcManager;
    this.storage = storageManager;
    this.relayStates = [0, 0, 0, 0]; // Current state of each relay
    this.lastUpdate = null;
  }

  /**
   * Convert time string "HH:MM" to minutes
   */
  timeToMinutes(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Check if current time matches any schedule
   */
  getCurrentScheduleState(relayId) {
    const relay = this.storage.getRelay(relayId);
    if (!relay || !relay.enabled) return 0;

    const currentTime = this.rtc.getScheduleTime();
    const currentMinutes = currentTime.hours * 60 + currentTime.minutes;
    const dayOfWeek = currentTime.dayOfWeek;

    // Check each schedule for this relay
    for (const schedule of relay.schedules) {
      if (!schedule.enabled) continue;

      // Check if today is in the schedule
      if (!schedule.daysOfWeek.includes(dayOfWeek)) continue;

      const startMinutes = this.timeToMinutes(schedule.startTime);
      const endMinutes = this.timeToMinutes(schedule.endTime);

      // Check if current time is within schedule window
      if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
        return 1; // Relay should be ON
      }
    }

    return 0; // No matching schedule, relay OFF
  }

  /**
   * Update all relay states based on schedules
   * Returns array of changes
   */
  updateRelayStates() {
    const changes = [];
    const time = this.rtc.getScheduleTime();

    // Only check once per minute to avoid flapping
    if (this.lastUpdate && (time.timestamp - this.lastUpdate) < 60) {
      return changes;
    }
    this.lastUpdate = time.timestamp;

    for (let relayId = 0; relayId < 4; relayId++) {
      const scheduleState = this.getCurrentScheduleState(relayId);
      const currentState = this.relayStates[relayId];

      if (scheduleState !== currentState) {
        this.relayStates[relayId] = scheduleState;
        changes.push({
          relayId,
          oldState: currentState,
          newState: scheduleState,
          source: 'schedule',
          timestamp: time.timestamp
        });

        console.log(`[Scheduler] Relay ${relayId} -> ${scheduleState ? 'ON' : 'OFF'} (schedule)`);
        this.storage.addLog(relayId, scheduleState ? 'ON' : 'OFF', 'schedule');
      }
    }

    return changes;
  }

  /**
   * Get current state of all relays
   */
  getRelayStates() {
    return this.relayStates.map((state, id) => ({
      id,
      state,
      name: this.storage.getRelay(id).name
    }));
  }

  /**
   * Manually override relay state
   */
  setManualOverride(relayId, state) {
    this.relayStates[relayId] = state ? 1 : 0;
    this.storage.setRelayState(relayId, state);
    this.storage.addLog(relayId, state ? 'ON' : 'OFF', 'manual');

    console.log(`[Scheduler] Relay ${relayId} -> ${state ? 'ON' : 'OFF'} (manual)`);
    
    return {
      relayId,
      state,
      source: 'manual'
    };
  }

  /**
   * Test schedule matching (for debugging)
   */
  testScheduleMatching() {
    const results = [];
    for (let relayId = 0; relayId < 4; relayId++) {
      const relay = this.storage.getRelay(relayId);
      const currentTime = this.rtc.getScheduleTime();
      
      results.push({
        relayId,
        relay: relay.name,
        currentTime: `${currentTime.hours}:${String(currentTime.minutes).padStart(2, '0')}`,
        dayOfWeek: currentTime.dayOfWeek,
        schedules: relay.schedules.map(s => ({
          ...s,
          matches: this.getCurrentScheduleState(relayId) === 1
        }))
      });
    }
    return results;
  }
}

module.exports = SchedulerEngine;
