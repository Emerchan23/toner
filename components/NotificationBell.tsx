'use client'

import { useState, useEffect, useRef } from 'react'
import { Bell, X, Check, CheckCheck, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

interface Notification {
  id: number
  type: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}

interface NotificationCount {
  unread: number
  total: number
}

const notificationTypeLabels: Record<string, { label: string; color: string }> = {
  damaged_printer: { label: 'Impressora Danificada', color: 'bg-red-500' },
  high_consumption: { label: 'Alto Consumo', color: 'bg-orange-500' },
  low_printer_stock: { label: 'Estoque Baixo - Impressoras', color: 'bg-yellow-500' },
  low_toner_stock: { label: 'Estoque Baixo - Toners', color: 'bg-blue-500' },
  low_ink_stock: { label: 'Estoque Baixo - Tintas', color: 'bg-purple-500' }
}

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [count, setCount] = useState<NotificationCount>({ unread: 0, total: 0 })
  const [isLoading, setIsLoading] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Fetch notification count
  const fetchCount = async () => {
    try {
      console.log('🔔 Buscando contagem de notificações...')
      const response = await fetch('/api/notifications/count')
      console.log('🔔 Resposta da contagem:', response.status, response.statusText)
      if (response.ok) {
        const data = await response.json()
        console.log('🔔 Dados da contagem recebidos:', data)
        setCount(data)
      } else {
        console.error('🔔 Erro na resposta da contagem:', response.status, response.statusText)
        const errorText = await response.text()
        console.error('🔔 Texto do erro:', errorText)
      }
    } catch (error) {
      console.error('🔔 Erro ao buscar contagem de notificações:', error)
    }
  }

  // Fetch notifications
  const fetchNotifications = async () => {
    setIsLoading(true)
    try {
      console.log('🔔 Buscando notificações...')
      const response = await fetch('/api/notifications?limit=20')
      console.log('🔔 Resposta das notificações:', response.status, response.statusText)
      if (response.ok) {
        const data = await response.json()
        console.log('🔔 Dados das notificações recebidos:', data)
        setNotifications(data.notifications || [])
      } else {
        console.error('🔔 Erro na resposta das notificações:', response.status, response.statusText)
        const errorText = await response.text()
        console.error('🔔 Texto do erro:', errorText)
      }
    } catch (error) {
      console.error('🔔 Erro ao buscar notificações:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Mark notification as read/unread
  const toggleReadStatus = async (notificationId: number, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_read: !currentStatus }),
      })

      if (response.ok) {
        setNotifications(prev =>
          prev.map(notif =>
            notif.id === notificationId
              ? { ...notif, is_read: !currentStatus }
              : notif
          )
        )
        fetchCount()
      }
    } catch (error) {
      console.error('Error updating notification:', error)
    }
  }

  // Mark all as read
  const markAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id)
    if (unreadIds.length === 0) return

    try {
      const response = await fetch('/api/notifications', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'mark_read',
          notificationIds: unreadIds
        }),
      })

      if (response.ok) {
        setNotifications(prev =>
          prev.map(notif => ({ ...notif, is_read: true }))
        )
        fetchCount()
      }
    } catch (error) {
      console.error('Error marking all as read:', error)
    }
  }

  // Delete notification
  const deleteNotification = async (notificationId: number) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setNotifications(prev => prev.filter(notif => notif.id !== notificationId))
        fetchCount()
      }
    } catch (error) {
      console.error('Error deleting notification:', error)
    }
  }

  // Clear all read notifications
  const clearReadNotifications = async () => {
    try {
      const response = await fetch('/api/notifications?read_only=true', {
        method: 'DELETE',
      })

      if (response.ok) {
        setNotifications(prev => prev.filter(notif => !notif.is_read))
        fetchCount()
      }
    } catch (error) {
      console.error('Error clearing read notifications:', error)
    }
  }

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))

    if (diffInHours < 1) {
      return 'Agora mesmo'
    } else if (diffInHours < 24) {
      return `${diffInHours}h atrás`
    } else {
      const diffInDays = Math.floor(diffInHours / 24)
      return `${diffInDays}d atrás`
    }
  }

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Fetch count on mount and set up polling
  useEffect(() => {
    fetchCount()
    const interval = setInterval(fetchCount, 30000) // Poll every 30 seconds
    return () => clearInterval(interval)
  }, [])

  // Fetch notifications when dropdown opens
  useEffect(() => {
    if (isOpen) {
      fetchNotifications()
    }
  }, [isOpen])

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="ghost"
        size="sm"
        className="relative p-2 hover:bg-gray-100"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Bell className={cn(
          "h-5 w-5 transition-colors",
          count.unread > 0 ? "text-blue-600" : "text-gray-600"
        )} />
        {count.unread > 0 && (
          <Badge 
            variant="destructive" 
            className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs animate-pulse"
          >
            {count.unread > 99 ? '99+' : count.unread}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <Card className="absolute right-0 top-full mt-2 w-80 shadow-lg border z-50 bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Notificações</CardTitle>
              <div className="flex items-center gap-2">
                {count.unread > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={markAllAsRead}
                    className="text-xs"
                  >
                    <CheckCheck className="h-4 w-4 mr-1" />
                    Marcar todas
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearReadNotifications}
                  className="text-xs"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Limpar lidas
                </Button>
              </div>
            </div>
            <div className="text-sm text-gray-600">
              {count.unread} não lidas de {count.total} total
            </div>
          </CardHeader>
          
          <Separator />
          
          <CardContent className="p-0">
            <ScrollArea className="h-96">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              ) : notifications.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>Nenhuma notificação</p>
                </div>
              ) : (
                <div className="divide-y">
                  {notifications.map((notification) => {
                    const typeInfo = notificationTypeLabels[notification.type] || { 
                      label: notification.type, 
                      color: 'bg-gray-500' 
                    }
                    
                    return (
                      <div
                        key={notification.id}
                        className={cn(
                          "p-4 hover:bg-gray-50 transition-colors",
                          !notification.is_read && "bg-blue-50 border-l-4 border-l-blue-500"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <div className={cn("w-2 h-2 rounded-full", typeInfo.color)} />
                              <span className="text-xs font-medium text-gray-600">
                                {typeInfo.label}
                              </span>
                              {!notification.is_read && (
                                <div className="w-2 h-2 bg-blue-600 rounded-full" />
                              )}
                            </div>
                            <h4 className="font-medium text-sm text-gray-900 mb-1">
                              {notification.title}
                            </h4>
                            <p className="text-sm text-gray-600 mb-2">
                              {notification.message}
                            </p>
                            <div className="text-xs text-gray-500">
                              {formatDate(notification.created_at)}
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleReadStatus(notification.id, notification.is_read)}
                              className="h-6 w-6 p-0"
                            >
                              <Check className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteNotification(notification.id)}
                              className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  )
}