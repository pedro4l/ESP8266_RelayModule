export interface Relay {
  id: number
  name: string
  state: boolean
  gpio: number
}

export interface Schedule {
  id: string
  relayId: number
  startTime: string
  endTime: string
  days: string[]
  enabled: boolean
}

export interface HistoryEvent {
  id: string
  relayId: number
  relayName: string
  action: 'ON' | 'OFF'
  trigger: 'Manual' | 'Auto'
  timestamp: Date
}

export type Screen = 'dashboard' | 'schedules' | 'history' | 'settings'
