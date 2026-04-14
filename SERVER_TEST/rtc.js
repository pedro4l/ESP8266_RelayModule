/**
 * RTC Manager - Virtual Real-Time Clock
 * Mimics DS3231 behavior on PC
 */

class RTCManager {
  constructor() {
    this.time = new Date();
    this.syncedAt = Math.floor(Date.now() / 1000);
    this.bootTime = Math.floor(Date.now() / 1000);
  }

  /**
   * Set time from browser timestamp
   * @param {number} timestamp - Unix timestamp (seconds)
   */
  setTime(timestamp) {
    this.time = new Date(timestamp * 1000);
    this.syncedAt = Math.floor(Date.now() / 1000);
    console.log(`[RTC] Time set to: ${this.getFormatted()}`);
    return {
      success: true,
      timestamp: Math.floor(this.time / 1000),
      formatted: this.getFormatted(),
      syncedAt: this.syncedAt
    };
  }

  /**
   * Get current time
   * @returns {object} Time object
   */
  getTime() {
    // Advance time based on elapsed real time
    const elapsedMs = Date.now() - (this.syncedAt * 1000);
    const currentTime = Math.floor(this.time / 1000) + Math.floor(elapsedMs / 1000);
    
    return {
      timestamp: currentTime,
      formatted: new Date(currentTime * 1000).toISOString(),
      dayOfWeek: new Date(currentTime * 1000).getDay(),
      hours: new Date(currentTime * 1000).getHours(),
      minutes: new Date(currentTime * 1000).getMinutes()
    };
  }

  /**
   * Get formatted time string
   * @returns {string} ISO format time
   */
  getFormatted() {
    const elapsedMs = Date.now() - (this.syncedAt * 1000);
    const current = Math.floor(this.time / 1000) + Math.floor(elapsedMs / 1000);
    return new Date(current * 1000).toISOString();
  }

  /**
   * Get time for schedule matching
   * @returns {object} {hours, minutes, dayOfWeek}
   */
  getScheduleTime() {
    const timeObj = this.getTime();
    return {
      hours: timeObj.hours,
      minutes: timeObj.minutes,
      dayOfWeek: timeObj.dayOfWeek,
      timestamp: timeObj.timestamp
    };
  }
}

module.exports = RTCManager;
