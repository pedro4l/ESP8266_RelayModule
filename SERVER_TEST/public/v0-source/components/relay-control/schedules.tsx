'use client'

import { useState } from 'react'
import { Plus, ChevronDown, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { Relay, Schedule } from '@/lib/types'
import { ScheduleModal } from './schedule-modal'

interface SchedulesProps {
  relays: Relay[]
  schedules: Schedule[]
  onAddSchedule: (schedule: Omit<Schedule, 'id'>) => void
  onUpdateSchedule: (id: string, schedule: Partial<Schedule>) => void
  onDeleteSchedule: (id: string) => void
}

export function Schedules({
  relays,
  schedules,
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
}: SchedulesProps) {
  const [expandedRelay, setExpandedRelay] = useState<number | null>(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedRelay, setSelectedRelay] = useState<Relay | null>(null)
  const [editSchedule, setEditSchedule] = useState<Schedule | null>(null)

  const openAddModal = (relay: Relay) => {
    setSelectedRelay(relay)
    setEditSchedule(null)
    setModalOpen(true)
  }

  const openEditModal = (relay: Relay, schedule: Schedule) => {
    setSelectedRelay(relay)
    setEditSchedule(schedule)
    setModalOpen(true)
  }

  const handleSave = (scheduleData: Omit<Schedule, 'id'>) => {
    if (editSchedule) {
      onUpdateSchedule(editSchedule.id, scheduleData)
    } else {
      onAddSchedule(scheduleData)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Schedules</h2>
        <span className="text-sm text-muted-foreground">
          {schedules.filter((s) => s.enabled).length} active
        </span>
      </div>

      <div className="space-y-3">
        {relays.map((relay) => {
          const relaySchedules = schedules.filter((s) => s.relayId === relay.id)
          const isExpanded = expandedRelay === relay.id

          return (
            <div
              key={relay.id}
              className="bg-card border border-border rounded-xl overflow-hidden"
            >
              <button
                onClick={() => setExpandedRelay(isExpanded ? null : relay.id)}
                className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="font-medium">{relay.name}</span>
                  <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-full">
                    {relaySchedules.length} schedule{relaySchedules.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <ChevronDown
                  className={cn(
                    'h-5 w-5 text-muted-foreground transition-transform duration-200',
                    isExpanded && 'rotate-180'
                  )}
                />
              </button>

              <div
                className={cn(
                  'overflow-hidden transition-all duration-300',
                  isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
                )}
              >
                <div className="border-t border-border p-4 space-y-3">
                  {relaySchedules.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No schedules configured
                    </p>
                  ) : (
                    relaySchedules.map((schedule) => (
                      <div
                        key={schedule.id}
                        className={cn(
                          'flex items-center justify-between p-3 rounded-lg bg-secondary/50',
                          !schedule.enabled && 'opacity-50'
                        )}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-medium">
                              {schedule.startTime} - {schedule.endTime}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {schedule.days.map((day) => (
                              <span
                                key={day}
                                className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary"
                              >
                                {day}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={schedule.enabled}
                            onCheckedChange={(checked) =>
                              onUpdateSchedule(schedule.id, { enabled: checked })
                            }
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEditModal(relay, schedule)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => onDeleteSchedule(schedule.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}

                  <Button
                    variant="outline"
                    className="w-full min-h-[48px]"
                    onClick={() => openAddModal(relay)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Schedule
                  </Button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {selectedRelay && (
        <ScheduleModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
          relayId={selectedRelay.id}
          relayName={selectedRelay.name}
          editSchedule={editSchedule}
        />
      )}
    </div>
  )
}
