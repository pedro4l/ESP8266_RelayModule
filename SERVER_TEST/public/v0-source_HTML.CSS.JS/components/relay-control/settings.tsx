'use client'

import { useState, useEffect } from 'react'
import { RefreshCw, Cpu, Info, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Relay } from '@/lib/types'
import { deviceInfo } from '@/lib/mock-data'

interface SettingsProps {
  relays: Relay[]
}

export function Settings({ relays }: SettingsProps) {
  const [currentTime, setCurrentTime] = useState<string>('')
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(
        new Date().toLocaleString('en-US', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      )
    }
    updateTime()
    const interval = setInterval(updateTime, 1000)
    return () => clearInterval(interval)
  }, [])

  const handleSync = () => {
    setSyncing(true)
    setTimeout(() => setSyncing(false), 1500)
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Settings</h2>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Info className="h-4 w-4 text-primary" />
            Device Info
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b border-border">
            <span className="text-muted-foreground">Name</span>
            <span className="font-medium">{deviceInfo.name}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-border">
            <span className="text-muted-foreground">Version</span>
            <span className="font-mono text-sm">{deviceInfo.version}</span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-muted-foreground">Uptime</span>
            <span className="font-mono text-sm text-success">{deviceInfo.uptime}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4 text-primary" />
            Time Sync
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-secondary/50 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Current Device Time</p>
            <p className="font-mono text-sm">{currentTime}</p>
          </div>
          <Button
            onClick={handleSync}
            disabled={syncing}
            className="w-full min-h-[48px]"
            variant="outline"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync with Browser'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Cpu className="h-4 w-4 text-primary" />
            Relay Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {relays.map((relay) => (
              <div
                key={relay.id}
                className="flex justify-between items-center py-2 border-b border-border last:border-0"
              >
                <span className="font-medium">{relay.name}</span>
                <span className="text-sm text-muted-foreground font-mono">
                  GPIO {relay.gpio}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Info className="h-4 w-4 text-primary" />
            About
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b border-border">
            <span className="text-muted-foreground">API Version</span>
            <span className="font-mono text-sm">{deviceInfo.apiVersion}</span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-muted-foreground">Interface</span>
            <span className="font-mono text-sm">v{deviceInfo.interfaceVersion}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
