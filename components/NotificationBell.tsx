'use client'

import { useState, useEffect, useRef } from 'react'
import { Bell, X, Check, CheckCheck, Trash2, AlertTriangle, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface Notification {
  id: string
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
  low_ink_stock: { label: 'Estoque Baixo - Tintas', color: 'bg-purple-500' },
  pending_maintenance: { label: 'Manutenção Pendente', color: 'bg-orange-600' },
  zero_supplies: { label: 'Estoque Zerado', color: 'bg-red-600' }
}

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [count, setCount] = useState({ total: 0, unread: 0 })
  const [isLoading, setIsLoading] = useState(false)
  const [filterType, setFilterType] = useState<string>('all')
  const [userPreferences, setUserPreferences] = useState<any>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Fetch user preferences
  const fetchUserPreferences = async () => {
    try {
      console.log('🔔 [DEBUG] Buscando preferências do usuário...')
      const response = await fetch('/api/notifications/preferences')
      console.log('🔔 [DEBUG] Resposta das preferências:', response.status, response.statusText)
      if (response.ok) {
        const data = await response.json()
        console.log('🔔 [DEBUG] Preferências recebidas:', data)
        setUserPreferences(data)
      } else {
        console.error('🔔 [DEBUG] Erro na resposta das preferências:', response.status, response.statusText)
        const errorText = await response.text()
        console.error('🔔 [DEBUG] Texto do erro das preferências:', errorText)
      }
    } catch (error) {
      console.error('🔔 [DEBUG] Erro ao buscar preferências:', error)
    }
  }

  // Fetch notification count
  const fetchCount = async () => {
    try {
      console.log('🔔 [DEBUG] Buscando contagem de notificações...')
      const response = await fetch('/api/notifications/count')
      console.log('🔔 [DEBUG] Resposta da contagem:', response.status, response.statusText)
      if (response.ok) {
        const data = await response.json()
        console.log('🔔 [DEBUG] Contagem recebida:', data)
        setCount(data)
      } else {
        console.error('🔔 [DEBUG] Erro na resposta da contagem:', response.status, response.statusText)
        const errorText = await response.text()
        console.error('🔔 [DEBUG] Texto do erro da contagem:', errorText)
      }
    } catch (error) {
      console.error('🔔 [DEBUG] Erro ao buscar contagem:', error)
    }
  }

  // Fetch notifications with filtering
  const fetchNotifications = async () => {
    setIsLoading(true)
    try {
      console.log('🔔 [DEBUG] Buscando notificações...')
      const response = await fetch('/api/notifications?limit=20')
      console.log('🔔 [DEBUG] Resposta das notificações:', response.status, response.statusText)
      if (response.ok) {
        const data = await response.json()
        console.log('🔔 [DEBUG] Dados das notificações recebidos:', data)
        console.log('🔔 [DEBUG] Total de notificações:', data.notifications?.length || 0)
        console.log('🔔 [DEBUG] Primeira notificação:', data.notifications?.[0])
        setNotifications(data.notifications || [])
      } else {
        console.error('🔔 [DEBUG] Erro na resposta das notificações:', response.status, response.statusText)
        const errorText = await response.text()
        console.error('🔔 [DEBUG] Texto do erro:', errorText)
      }
    } catch (error) {
      console.error('🔔 [DEBUG] Erro ao buscar notificações:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Filter notifications based on user preferences and filter type
  const filteredNotifications = notifications.filter(notification => {
    // Filter by type
    if (filterType !== 'all') {
      if (filterType === 'critical') {
        return ['low_stock', 'printer_offline', 'printer_error'].includes(notification.type)
      } else if (filterType === 'unread') {
        return !notification.is_read
      } else if (filterType === 'read') {
        return notification.is_read
      }
    }
    return true
  })

  // Check if notification is critical
  const isCriticalNotification = (type: string) => {
    return ['low_stock', 'printer_offline', 'printer_error'].includes(type)
  }

  // Count critical notifications
  const criticalCount = notifications.filter(n => !n.is_read && isCriticalNotification(n.type)).length

  // Mark notification as read/unread
  const toggleReadStatus = async (notificationId: string, currentStatus: boolean) => {
    console.log('🔔 [DEBUG] toggleReadStatus chamado:', { notificationId, currentStatus, newStatus: !currentStatus })
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_read: !currentStatus }),
      })

      console.log('🔔 [DEBUG] Response status:', response.status)
      const responseData = await response.json()
      console.log('🔔 [DEBUG] Response data:', responseData)

      if (response.ok) {
        console.log('🔔 [DEBUG] Atualizando estado local...')
        setNotifications(prev =>
          prev.map(notif =>
            notif.id === notificationId
              ? { ...notif, is_read: !currentStatus }
              : notif
          )
        )
        fetchCount()
        console.log('🔔 [DEBUG] Estado atualizado com sucesso!')
      } else {
        console.error('🔔 [ERROR] Falha na resposta:', JSON.stringify({
          notificationId,
          status: response.status,
          statusText: response.statusText,
          url: response.url,
          responseData: responseData || 'No response data'
        }, null, 2))
      }
    } catch (error) {
      console.error('🔔 [ERROR] Erro ao atualizar notificação:', JSON.stringify({
        notificationId,
        errorType: error?.constructor?.name || 'Unknown',
        errorMessage: error?.message || 'No message',
        errorStack: error?.stack || 'No stack trace',
        timestamp: new Date().toISOString()
      }, null, 2))
      console.error('🔔 [ERROR] Erro original:', error?.toString() || 'Unknown error')
    }
  }

  // Mark all as read
  const markAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id)
    console.log('🔔 [DEBUG] markAllAsRead chamado:', { unreadIds, count: unreadIds.length })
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

      console.log('🔔 [DEBUG] markAllAsRead response status:', response.status)
      const responseData = await response.json()
      console.log('🔔 [DEBUG] markAllAsRead response data:', responseData)

      if (response.ok) {
        console.log('🔔 [DEBUG] Marcando todas como lidas no estado local...')
        setNotifications(prev =>
          prev.map(notif => ({ ...notif, is_read: true }))
        )
        fetchCount()
        console.log('🔔 [DEBUG] Todas marcadas como lidas com sucesso!')
      } else {
        console.error('🔔 [ERROR] Falha ao marcar todas como lidas:', JSON.stringify({
          status: response.status,
          statusText: response.statusText,
          url: response.url,
          responseData: responseData || 'No response data',
          unreadIds: unreadIds
        }, null, 2))
      }
    } catch (error) {
      console.error('🔔 [ERROR] Erro ao marcar todas como lidas:', JSON.stringify({
        errorType: error?.constructor?.name || 'Unknown',
        errorMessage: error?.message || 'No message',
        errorStack: error?.stack || 'No stack trace',
        timestamp: new Date().toISOString(),
        unreadIds: unreadIds
      }, null, 2))
      console.error('🔔 [ERROR] Erro original:', error?.toString() || 'Unknown error')
    }
  }

  // Delete notification
  const deleteNotification = async (notificationId: string) => {
    console.log('🔔 [DEBUG] deleteNotification chamado:', { notificationId })
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE',
      })

      console.log('🔔 [DEBUG] deleteNotification response status:', response.status)
      console.log('🔔 [DEBUG] deleteNotification response headers:', Object.fromEntries(response.headers.entries()))
      
      let responseData
      try {
        responseData = await response.json()
        console.log('🔔 [DEBUG] deleteNotification response data:', responseData)
      } catch (jsonError) {
        console.error('🔔 [ERROR] Erro ao fazer parse do JSON da resposta:', jsonError)
        const responseText = await response.text()
        console.log('🔔 [DEBUG] deleteNotification response text:', responseText)
        responseData = { error: 'Invalid JSON response', text: responseText }
      }

      if (response.ok) {
        console.log('🔔 [DEBUG] Removendo notificação do estado local...')
        setNotifications(prev => prev.filter(notif => notif.id !== notificationId))
        fetchCount()
        console.log('🔔 [DEBUG] Notificação removida com sucesso!')
      } else if (response.status === 404) {
        // Notification already deleted - remove from local state anyway
        console.log('🔔 [DEBUG] Notificação já foi excluída, removendo do estado local...')
        setNotifications(prev => prev.filter(notif => notif.id !== notificationId))
        fetchCount()
        console.log('🔔 [DEBUG] Notificação removida do estado local (já excluída no servidor)!')
      } else {
        const errorDetails = {
          notificationId,
          status: response.status,
          statusText: response.statusText,
          url: response.url,
          headers: Object.fromEntries(response.headers.entries()),
          responseData: responseData || 'No response data',
          timestamp: new Date().toISOString()
        }
        console.error('🔔 [ERROR] Falha ao excluir notificação - Detalhes completos:', JSON.stringify(errorDetails, null, 2))
        console.error('🔔 [ERROR] Response data type:', typeof responseData)
        console.error('🔔 [ERROR] Response data keys:', responseData ? Object.keys(responseData) : 'No keys')
      }
    } catch (error) {
      const errorDetails = {
        notificationId,
        errorType: error?.constructor?.name || 'Unknown',
        errorMessage: error?.message || 'No message',
        errorStack: error?.stack || 'No stack trace',
        timestamp: new Date().toISOString()
      }
      console.error('🔔 [ERROR] Erro ao excluir notificação - Detalhes completos:', JSON.stringify(errorDetails, null, 2))
      console.error('🔔 [ERROR] Erro original:', error?.toString() || 'Unknown error')
      console.error('🔔 [ERROR] Tipo do erro:', typeof error)
      console.error('🔔 [ERROR] Propriedades do erro:', error ? Object.keys(error) : 'No properties')
    }
  }

  // Clear all read notifications
  const clearReadNotifications = async () => {
    const readNotifications = notifications.filter(n => n.is_read)
    console.log('🔔 [DEBUG] clearReadNotifications chamado:', { readCount: readNotifications.length })
    try {
      const response = await fetch('/api/notifications?all=true&read_only=true', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      console.log('🔔 [DEBUG] clearReadNotifications response status:', response.status)
      const responseData = await response.json()
      console.log('🔔 [DEBUG] clearReadNotifications response data:', responseData)

      if (response.ok) {
        console.log('🔔 [DEBUG] Removendo notificações lidas do estado local...')
        setNotifications(prev => prev.filter(notif => !notif.is_read))
        fetchCount()
        console.log('🔔 [DEBUG] Notificações lidas removidas com sucesso!')
      } else {
        console.error('🔔 [ERROR] Falha ao limpar notificações lidas:', JSON.stringify({
          status: response.status,
          statusText: response.statusText,
          url: response.url,
          responseData: responseData || 'No response data',
          readCount: readNotifications.length
        }, null, 2))
      }
    } catch (error) {
      console.error('🔔 [ERROR] Erro ao limpar notificações lidas:', JSON.stringify({
        errorType: error?.constructor?.name || 'Unknown',
        errorMessage: error?.message || 'No message',
        errorStack: error?.stack || 'No stack trace',
        timestamp: new Date().toISOString()
      }, null, 2))
      console.error('🔔 [ERROR] Erro original:', error?.toString() || 'Unknown error')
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

  // Fetch count and preferences on mount and set up polling
  useEffect(() => {
    fetchCount()
    fetchUserPreferences()
    const interval = setInterval(() => {
      fetchCount()
      fetchUserPreferences()
    }, 30000) // Poll every 30 seconds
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
        size="lg"
        className="relative p-4 hover:bg-gray-100"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="relative">
          <Bell className={cn(
            "h-14 w-14 transition-colors",
            count.unread > 0 ? "text-blue-600" : "text-gray-600"
          )} />
          {criticalCount > 0 && (
            <AlertTriangle className="absolute -top-2 -left-2 h-5 w-5 text-red-500 animate-pulse" />
          )}
        </div>
        {count.unread > 0 && (
          <Badge 
            variant="destructive"
            className={cn(
              "absolute top-0 right-0 h-8 w-8 flex items-center justify-center p-0 text-sm font-bold bg-red-500 text-white border-2 border-white shadow-lg",
              criticalCount > 0 && "animate-pulse"
            )}
          >
            {count.unread > 99 ? '99+' : count.unread}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <Card className="absolute right-0 top-full mt-2 w-80 shadow-lg border z-50 bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between mb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                Notificações
                {criticalCount > 0 && (
                  <Badge variant="destructive" className="text-xs px-2 py-1">
                    {criticalCount} críticas
                  </Badge>
                )}
              </CardTitle>
              <div className="flex items-center gap-1">
                {count.unread > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={markAllAsRead}
                    className="text-xs h-8 px-2 hover:bg-green-100 hover:text-green-700"
                    title="Marcar todas como lidas"
                  >
                    <CheckCheck className="h-4 w-4 mr-1" />
                    Marcar todas
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearReadNotifications}
                  className="text-xs h-8 px-2 hover:bg-red-100 hover:text-red-700"
                  title="Limpar notificações lidas"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Limpar lidas
                </Button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600 font-medium">
                {count.unread} não lidas de {count.total} total
              </div>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-32 h-8 text-xs">
                  <Filter className="h-3 w-3 mr-1 flex-shrink-0" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="critical">Críticas</SelectItem>
                  <SelectItem value="unread">Não lidas</SelectItem>
                  <SelectItem value="read">Lidas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          
          <Separator />
          
          <CardContent className="p-0">
            <ScrollArea className="h-96">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>
                    {filterType === 'all' ? 'Nenhuma notificação' : 
                     filterType === 'critical' ? 'Nenhuma notificação crítica' :
                     filterType === 'unread' ? 'Nenhuma notificação não lida' :
                     'Nenhuma notificação lida'}
                  </p>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredNotifications.map((notification) => {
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
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <div className={cn("w-2 h-2 rounded-full flex-shrink-0", typeInfo.color)} />
                              <span className="text-xs font-medium text-gray-600">
                                {typeInfo.label}
                              </span>
                              {isCriticalNotification(notification.type) && (
                                <AlertTriangle className="h-3 w-3 text-red-500 flex-shrink-0" />
                              )}
                              {!notification.is_read && (
                                <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0" />
                              )}
                            </div>
                            <h4 className="font-medium text-sm text-gray-900 mb-1 leading-tight">
                              {notification.title}
                            </h4>
                            <p className="text-sm text-gray-600 mb-2 leading-relaxed">
                              {notification.message}
                            </p>
                            <div className="text-xs text-gray-500">
                              {formatDate(notification.created_at)}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleReadStatus(notification.id, notification.is_read)}
                              className="h-8 w-8 p-0 hover:bg-green-100 hover:text-green-700"
                              title={notification.is_read ? "Marcar como não lida" : "Marcar como lida"}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteNotification(notification.id)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-100"
                              title="Excluir notificação"
                            >
                              <X className="h-4 w-4" />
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