'use client'

import { Power, PowerOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { Relay } from '@/lib/types'

interface RelayCardProps {
  relay: Relay
  onToggle: (id: number, state: boolean) => void
}

export function RelayCard({ relay, onToggle }: RelayCardProps) {
  return (
    <Card className={cn(
      'transition-all duration-300 hover:shadow-lg',
      relay.state ? 'border-success/50 shadow-success/10' : 'border-border'
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium">{relay.name}</CardTitle>
          <div className="flex items-center gap-2">
            <div
              className={cn(
                'w-3 h-3 rounded-full transition-colors duration-300',
                relay.state ? 'bg-success animate-pulse' : 'bg-destructive'
              )}
            />
            <span className={cn(
              'text-xs font-semibold',
              relay.state ? 'text-success' : 'text-destructive'
            )}>
              {relay.state ? 'ON' : 'OFF'}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="flex gap-2">
          <Button
            onClick={() => onToggle(relay.id, true)}
            disabled={relay.state}
            className={cn(
              'flex-1 min-h-[48px] font-semibold transition-all duration-200',
              'active:scale-[0.97]',
              relay.state
                ? 'bg-success/20 text-success border border-success/30 hover:bg-success/30'
                : 'bg-success text-success-foreground hover:bg-success/90'
            )}
            variant={relay.state ? 'outline' : 'default'}
          >
            <Power className="h-4 w-4 mr-2" />
            ON
          </Button>
          <Button
            onClick={() => onToggle(relay.id, false)}
            disabled={!relay.state}
            className={cn(
              'flex-1 min-h-[48px] font-semibold transition-all duration-200',
              'active:scale-[0.97]',
              !relay.state
                ? 'bg-destructive/20 text-destructive border border-destructive/30 hover:bg-destructive/30'
                : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
            )}
            variant={!relay.state ? 'outline' : 'default'}
          >
            <PowerOff className="h-4 w-4 mr-2" />
            OFF
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
