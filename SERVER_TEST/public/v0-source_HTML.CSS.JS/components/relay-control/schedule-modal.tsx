'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { Schedule } from '@/lib/types'

interface ScheduleModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (schedule: Omit<Schedule, 'id'>) => void
  relayId: number
  relayName: string
  editSchedule?: Schedule | null
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function ScheduleModal({
  isOpen,
  onClose,
  onSave,
  relayId,
  relayName,
  editSchedule,
}: ScheduleModalProps) {
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('17:00')
  const [selectedDays, setSelectedDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
  const [enabled, setEnabled] = useState(true)

  useEffect(() => {
    if (editSchedule) {
      setStartTime(editSchedule.startTime)
      setEndTime(editSchedule.endTime)
      setSelectedDays(editSchedule.days)
      setEnabled(editSchedule.enabled)
    } else {
      setStartTime('08:00')
      setEndTime('17:00')
      setSelectedDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
      setEnabled(true)
    }
  }, [editSchedule, isOpen])

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  const handleSave = () => {
    onSave({
      relayId,
      startTime,
      endTime,
      days: selectedDays,
      enabled,
    })
    onClose()
  }

  if (!isOpen) return null

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="fixed inset-x-4 bottom-4 z-50 bg-card border border-border rounded-xl p-6 shadow-xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-md animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-300">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold">
            {editSchedule ? 'Edit Schedule' : 'Add Schedule'}
          </h3>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <p className="text-sm text-muted-foreground mb-6">{relayName}</p>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startTime">Start Time</Label>
              <input
                type="time"
                id="startTime"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-12 px-3 rounded-lg bg-input border border-border text-foreground text-base"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endTime">End Time</Label>
              <input
                type="time"
                id="endTime"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-12 px-3 rounded-lg bg-input border border-border text-foreground text-base"
              />
            </div>
          </div>

          <div className="space-y-3">
            <Label>Days</Label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <button
                  key={day}
                  onClick={() => toggleDay(day)}
                  className={cn(
                    'min-w-[44px] h-10 px-3 rounded-lg font-medium text-sm',
                    'transition-all duration-200 active:scale-95',
                    selectedDays.includes(day)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                  )}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Checkbox
              id="enabled"
              checked={enabled}
              onCheckedChange={(checked) => setEnabled(checked as boolean)}
            />
            <Label htmlFor="enabled" className="cursor-pointer">
              Enable schedule
            </Label>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 min-h-[48px]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={selectedDays.length === 0}
              className="flex-1 min-h-[48px] bg-primary text-primary-foreground"
            >
              Save
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
