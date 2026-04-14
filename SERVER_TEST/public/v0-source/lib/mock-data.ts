import { Relay, Schedule, HistoryEvent } from './types'

export const initialRelays: Relay[] = [
  { id: 1, name: 'Relay 1', state: true, gpio: 5 },
  { id: 2, name: 'Relay 2', state: false, gpio: 4 },
  { id: 3, name: 'Relay 3', state: true, gpio: 0 },
  { id: 4, name: 'Relay 4', state: false, gpio: 2 },
]

export const initialSchedules: Schedule[] = [
  {
    id: '1',
    relayId: 1,
    startTime: '08:00',
    endTime: '17:00',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    enabled: true,
  },
  {
    id: '2',
    relayId: 1,
    startTime: '20:00',
    endTime: '22:00',
    days: ['Sat', 'Sun'],
    enabled: false,
  },
  {
    id: '3',
    relayId: 2,
    startTime: '06:00',
    endTime: '08:00',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    enabled: true,
  },
  {
    id: '4',
    relayId: 3,
    startTime: '18:00',
    endTime: '23:00',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    enabled: true,
  },
]

const now = new Date()
const createTime = (hoursAgo: number, minutesOffset = 0): Date => {
  const time = new Date(now)
  time.setHours(time.getHours() - hoursAgo)
  time.setMinutes(time.getMinutes() - minutesOffset)
  return time
}

export const initialHistory: HistoryEvent[] = [
  { id: '1', relayId: 1, relayName: 'Relay 1', action: 'ON', trigger: 'Auto', timestamp: createTime(0, 15) },
  { id: '2', relayId: 2, relayName: 'Relay 2', action: 'OFF', trigger: 'Manual', timestamp: createTime(0, 45) },
  { id: '3', relayId: 3, relayName: 'Relay 3', action: 'ON', trigger: 'Auto', timestamp: createTime(1, 10) },
  { id: '4', relayId: 1, relayName: 'Relay 1', action: 'OFF', trigger: 'Manual', timestamp: createTime(2, 0) },
  { id: '5', relayId: 4, relayName: 'Relay 4', action: 'ON', trigger: 'Auto', timestamp: createTime(2, 30) },
  { id: '6', relayId: 4, relayName: 'Relay 4', action: 'OFF', trigger: 'Auto', timestamp: createTime(3, 0) },
  { id: '7', relayId: 2, relayName: 'Relay 2', action: 'ON', trigger: 'Manual', timestamp: createTime(3, 45) },
  { id: '8', relayId: 3, relayName: 'Relay 3', action: 'OFF', trigger: 'Manual', timestamp: createTime(4, 15) },
  { id: '9', relayId: 1, relayName: 'Relay 1', action: 'ON', trigger: 'Auto', timestamp: createTime(5, 0) },
  { id: '10', relayId: 2, relayName: 'Relay 2', action: 'OFF', trigger: 'Auto', timestamp: createTime(5, 30) },
  { id: '11', relayId: 3, relayName: 'Relay 3', action: 'ON', trigger: 'Manual', timestamp: createTime(6, 0) },
  { id: '12', relayId: 4, relayName: 'Relay 4', action: 'ON', trigger: 'Auto', timestamp: createTime(6, 45) },
]

export const deviceInfo = {
  name: 'RelayControl',
  version: '1.0.0',
  uptime: '42h 23m',
  apiVersion: '1.0.0',
  interfaceVersion: '1.0.0',
}
