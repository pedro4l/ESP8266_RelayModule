'use client'

import { useState } from 'react'
import { Power, PowerOff } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { Relay, HistoryEvent } from '@/lib/types'

interface HistoryProps {
  relays: Relay[]
  history: HistoryEvent[]
}

export function History({ relays, history }: HistoryProps) {
  const [filter, setFilter] = useState<string>('all')

  const filteredHistory = filter === 'all'
    ? history
    : history.filter((event) => event.relayId === parseInt(filter))

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  const todayStats = history.reduce(
    (acc, event) => {
      const today = new Date()
      const eventDate = new Date(event.timestamp)
      if (
        eventDate.getDate() === today.getDate() &&
        eventDate.getMonth() === today.getMonth() &&
        eventDate.getFullYear() === today.getFullYear()
      ) {
        if (event.action === 'ON') acc.on++
        else acc.off++
      }
      return acc
    },
    { on: 0, off: 0 }
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">History</h2>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Relays</SelectItem>
            {relays.map((relay) => (
              <SelectItem key={relay.id} value={relay.id.toString()}>
                {relay.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Today&apos;s Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-success" />
              <span className="text-lg font-bold">{todayStats.on}</span>
              <span className="text-sm text-muted-foreground">ON</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-destructive" />
              <span className="text-lg font-bold">{todayStats.off}</span>
              <span className="text-sm text-muted-foreground">OFF</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {filteredHistory.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No events found
          </div>
        ) : (
          filteredHistory.map((event) => (
            <div
              key={event.id}
              className={cn(
                'flex items-center gap-4 p-3 rounded-lg border border-border',
                event.trigger === 'Auto'
                  ? 'bg-primary/5'
                  : 'bg-secondary/50'
              )}
            >
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center',
                  event.action === 'ON' ? 'bg-success/20' : 'bg-destructive/20'
                )}
              >
                {event.action === 'ON' ? (
                  <Power className="h-4 w-4 text-success" />
                ) : (
                  <PowerOff className="h-4 w-4 text-destructive" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{event.relayName}</span>
                  <span
                    className={cn(
                      'text-xs px-2 py-0.5 rounded-full font-medium',
                      event.action === 'ON'
                        ? 'bg-success/20 text-success'
                        : 'bg-destructive/20 text-destructive'
                    )}
                  >
                    {event.action}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">
                  <span
                    className={cn(
                      event.trigger === 'Auto' ? 'text-primary' : ''
                    )}
                  >
                    {event.trigger}
                  </span>
                </div>
              </div>
              <span className="text-sm font-mono text-muted-foreground">
                [{formatTime(event.timestamp)}]
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
