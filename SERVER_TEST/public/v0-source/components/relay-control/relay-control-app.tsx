'use client'

import { useState, useCallback } from 'react'
import { Header } from './header'
import { Sidebar } from './sidebar'
import { Dashboard } from './dashboard'
import { Schedules } from './schedules'
import { History } from './history'
import { Settings } from './settings'
import { Screen, Relay, Schedule, HistoryEvent } from '@/lib/types'
import { initialRelays, initialSchedules, initialHistory } from '@/lib/mock-data'

export function RelayControlApp() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [relays, setRelays] = useState<Relay[]>(initialRelays)
  const [schedules, setSchedules] = useState<Schedule[]>(initialSchedules)
  const [history, setHistory] = useState<HistoryEvent[]>(initialHistory)
  const [isConnected] = useState(true)

  const handleToggleRelay = useCallback((id: number, state: boolean) => {
    setRelays((prev) =>
      prev.map((relay) => (relay.id === id ? { ...relay, state } : relay))
    )

    const relay = relays.find((r) => r.id === id)
    if (relay) {
      const newEvent: HistoryEvent = {
        id: Date.now().toString(),
        relayId: id,
        relayName: relay.name,
        action: state ? 'ON' : 'OFF',
        trigger: 'Manual',
        timestamp: new Date(),
      }
      setHistory((prev) => [newEvent, ...prev])
    }
  }, [relays])

  const handleAllOff = useCallback(() => {
    setRelays((prev) => prev.map((relay) => ({ ...relay, state: false })))

    const newEvents: HistoryEvent[] = relays
      .filter((r) => r.state)
      .map((relay) => ({
        id: `${Date.now()}-${relay.id}`,
        relayId: relay.id,
        relayName: relay.name,
        action: 'OFF' as const,
        trigger: 'Manual' as const,
        timestamp: new Date(),
      }))

    setHistory((prev) => [...newEvents, ...prev])
  }, [relays])

  const handleAddSchedule = useCallback((schedule: Omit<Schedule, 'id'>) => {
    const newSchedule: Schedule = {
      ...schedule,
      id: Date.now().toString(),
    }
    setSchedules((prev) => [...prev, newSchedule])
  }, [])

  const handleUpdateSchedule = useCallback((id: string, updates: Partial<Schedule>) => {
    setSchedules((prev) =>
      prev.map((schedule) =>
        schedule.id === id ? { ...schedule, ...updates } : schedule
      )
    )
  }, [])

  const handleDeleteSchedule = useCallback((id: string) => {
    setSchedules((prev) => prev.filter((schedule) => schedule.id !== id))
  }, [])

  const renderScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <Dashboard
            relays={relays}
            onToggleRelay={handleToggleRelay}
            onAllOff={handleAllOff}
          />
        )
      case 'schedules':
        return (
          <Schedules
            relays={relays}
            schedules={schedules}
            onAddSchedule={handleAddSchedule}
            onUpdateSchedule={handleUpdateSchedule}
            onDeleteSchedule={handleDeleteSchedule}
          />
        )
      case 'history':
        return <History relays={relays} history={history} />
      case 'settings':
        return <Settings relays={relays} />
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="lg:flex">
        <Sidebar
          currentScreen={currentScreen}
          onNavigate={setCurrentScreen}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <div className="flex-1 flex flex-col min-h-screen">
          <Header
            onMenuClick={() => setSidebarOpen(true)}
            isConnected={isConnected}
          />
          <main className="flex-1 p-4 lg:p-6 overflow-auto">
            <div className="max-w-4xl mx-auto">
              {renderScreen()}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
