'use client'

import { StopCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { RelayCard } from './relay-card'
import { Relay } from '@/lib/types'

interface DashboardProps {
  relays: Relay[]
  onToggleRelay: (id: number, state: boolean) => void
  onAllOff: () => void
}

export function Dashboard({ relays, onToggleRelay, onAllOff }: DashboardProps) {
  const anyOn = relays.some((r) => r.state)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Dashboard</h2>
        <span className="text-sm text-muted-foreground">
          {relays.filter((r) => r.state).length} of {relays.length} active
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {relays.map((relay) => (
          <RelayCard key={relay.id} relay={relay} onToggle={onToggleRelay} />
        ))}
      </div>

      <Button
        onClick={onAllOff}
        disabled={!anyOn}
        className="w-full min-h-[56px] bg-destructive text-destructive-foreground hover:bg-destructive/90 font-bold text-lg active:scale-[0.98] transition-all duration-200"
      >
        <StopCircle className="h-5 w-5 mr-2" />
        All Off
      </Button>
    </div>
  )
}
