"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { Bell, Settings, AlertTriangle, Package, Printer, TrendingUp, AlertCircle, Wrench } from 'lucide-react'

interface NotificationPreference {
  id?: string
  notification_type: string
  enabled: boolean
}

interface NotificationTypeConfig {
  key: string
  label: string
  description: string
  icon: React.ReactNode
  category: 'critical' | 'important' | 'informative'
  defaultEnabled: boolean
}

const notificationTypes: NotificationTypeConfig[] = [
  {
    key: 'low_toner_stock',
    label: 'Estoque Baixo - Toner',
    description: 'Notifica quando o estoque de toner está abaixo do mínimo',
    icon: <Package className="h-4 w-4" />,
    category: 'critical',
    defaultEnabled: true
  },
  {
    key: 'low_ink_stock', 
    label: 'Estoque Baixo - Tinta',
    description: 'Notifica quando o estoque de tinta está abaixo do mínimo',
    icon: <Package className="h-4 w-4" />,
    category: 'critical',
    defaultEnabled: true
  },
  {
    key: 'zero_supplies',
    label: 'Estoque Zerado',
    description: 'Notifica quando algum suprimento está com estoque zero',
    icon: <AlertTriangle className="h-4 w-4" />,
    category: 'critical',
    defaultEnabled: true
  },
  {
    key: 'damaged_printer',
    label: 'Impressora com Problema',
    description: 'Notifica sobre impressoras com status de manutenção pendente',
    icon: <Printer className="h-4 w-4" />,
    category: 'important',
    defaultEnabled: true
  },
  {
    key: 'pending_maintenance',
    label: 'Manutenção Pendente',
    description: 'Notifica sobre manutenções agendadas ou pendentes',
    icon: <Wrench className="h-4 w-4" />,
    category: 'important',
    defaultEnabled: true
  },
  {
    key: 'high_consumption',
    label: 'Alto Consumo',
    description: 'Notifica sobre consumo acima da média (pode gerar muitas notificações)',
    icon: <TrendingUp className="h-4 w-4" />,
    category: 'informative',
    defaultEnabled: false
  }
]

const categoryColors = {
  critical: 'destructive',
  important: 'default',
  informative: 'secondary'
} as const

const categoryLabels = {
  critical: 'Crítico',
  important: 'Importante', 
  informative: 'Informativo'
}

export default function NotificationSettings() {
  const [preferences, setPreferences] = useState<NotificationPreference[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  // Carregar preferências do usuário
  useEffect(() => {
    loadPreferences()
  }, [])

  const loadPreferences = async () => {
    try {
      setLoading(true)
      console.log('🔧 [DEBUG] === CARREGANDO PREFERÊNCIAS ===')
      console.log('🔧 [DEBUG] Fazendo requisição GET para /api/notifications/preferences')
      
      const response = await fetch('/api/notifications/preferences', {
        credentials: 'include' // Garantir que cookies de sessão sejam enviados
      })
      
      console.log('🔧 [DEBUG] Resposta recebida:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('🔧 [DEBUG] Erro na resposta:', errorText)
        throw new Error('Erro ao carregar preferências')
      }

      const data = await response.json()
      console.log('🔧 [DEBUG] Dados recebidos completos:', JSON.stringify(data, null, 2))
      
      if (data.success) {
        console.log('🔧 [DEBUG] Definindo preferências no estado:', data.preferences?.length || 0, 'itens')
        setPreferences(data.preferences || [])
        console.log('🔧 [DEBUG] Estado atualizado com sucesso')
      } else {
        throw new Error(data.error || 'Erro desconhecido')
      }
    } catch (error) {
      console.error('🔧 [DEBUG] ERRO ao carregar preferências:', error)
      toast({
        title: "Erro",
        description: "Não foi possível carregar as preferências de notificação",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
      console.log('🔧 [DEBUG] === FIM CARREGAMENTO ===')
    }
  }

  const savePreferences = async () => {
    try {
      setSaving(true)
      console.log('🔧 [DEBUG] === SALVANDO PREFERÊNCIAS ===')
      console.log('🔧 [DEBUG] Estado atual das preferências:', JSON.stringify(preferences, null, 2))
      
      const requestBody = { preferences }
      console.log('🔧 [DEBUG] Corpo da requisição:', JSON.stringify(requestBody, null, 2))
      
      const response = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Garantir que cookies de sessão sejam enviados
        body: JSON.stringify(requestBody)
      })

      console.log('🔧 [DEBUG] Resposta do salvamento:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('🔧 [DEBUG] Erro na resposta do salvamento:', errorText)
        throw new Error('Erro ao salvar preferências')
      }

      const data = await response.json()
      console.log('🔧 [DEBUG] Dados retornados do salvamento:', JSON.stringify(data, null, 2))
      
      if (data.success) {
        console.log('🔧 [DEBUG] Salvamento bem-sucedido!')
        console.log('🔧 [DEBUG] Atualizando estado com dados retornados:', data.preferences?.length || 0, 'itens')
        
        // Atualizar estado com os dados retornados do servidor
        setPreferences(data.preferences || preferences)
        
        toast({
          title: "Sucesso",
          description: data.message || "Preferências salvas com sucesso"
        })
        
        console.log('🔧 [DEBUG] Estado final após salvamento:', JSON.stringify(data.preferences || preferences, null, 2))
      } else {
        throw new Error(data.error || 'Erro desconhecido')
      }
    } catch (error) {
      console.error('🔧 [DEBUG] ERRO ao salvar preferências:', error)
      toast({
        title: "Erro",
        description: "Não foi possível salvar as preferências",
        variant: "destructive"
      })
    } finally {
      setSaving(false)
      console.log('🔧 [DEBUG] === FIM SALVAMENTO ===')
    }
  }

  const togglePreference = (notificationType: string) => {
    console.log('🔧 [DEBUG] === ALTERANDO PREFERÊNCIA ===')
    console.log('🔧 [DEBUG] Tipo de notificação:', notificationType)
    console.log('🔧 [DEBUG] Estado antes da alteração:', JSON.stringify(preferences, null, 2))
    
    setPreferences(prev => {
      const existing = prev.find(p => p.notification_type === notificationType)
      
      let newPreferences
      if (existing) {
        // Atualizar existente
        newPreferences = prev.map(p => 
          p.notification_type === notificationType 
            ? { ...p, enabled: !p.enabled }
            : p
        )
        console.log('🔧 [DEBUG] Atualizando preferência existente')
      } else {
        // Criar nova
        newPreferences = [...prev, {
          notification_type: notificationType,
          enabled: true
        }]
        console.log('🔧 [DEBUG] Criando nova preferência')
      }
      
      console.log('🔧 [DEBUG] Estado após alteração:', JSON.stringify(newPreferences, null, 2))
      return newPreferences
    })
    
    console.log('🔧 [DEBUG] === FIM ALTERAÇÃO ===')
  }

  const isEnabled = (notificationType: string): boolean => {
    const pref = preferences.find(p => p.notification_type === notificationType)
    return pref ? pref.enabled : notificationTypes.find(t => t.key === notificationType)?.defaultEnabled || false
  }

  const getEnabledCount = (category: string): number => {
    return notificationTypes
      .filter(type => type.category === category)
      .filter(type => isEnabled(type.key))
      .length
  }

  const getTotalCount = (category: string): number => {
    return notificationTypes.filter(type => type.category === category).length
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Configurações de Notificação
          </CardTitle>
          <CardDescription>
            Carregando preferências...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center justify-between p-4 border rounded-lg animate-pulse">
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="h-3 bg-gray-100 rounded w-48"></div>
                </div>
                <div className="h-6 w-11 bg-gray-200 rounded-full"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Configurações de Notificação
        </CardTitle>
        <CardDescription>
          Configure quais tipos de notificação você deseja receber. As notificações críticas são recomendadas para manter o controle do estoque.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Notificações Críticas */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <h3 className="text-lg font-semibold">Notificações Críticas</h3>
              <Badge variant={categoryColors.critical}>
                {getEnabledCount('critical')}/{getTotalCount('critical')} ativas
              </Badge>
            </div>
          </div>
          
          <div className="space-y-3">
            {notificationTypes
              .filter(type => type.category === 'critical')
              .map(type => (
                <div key={type.key} className="flex items-center justify-between p-4 border rounded-lg bg-red-50/50">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 text-red-600">
                      {type.icon}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={type.key} className="text-sm font-medium cursor-pointer">
                        {type.label}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {type.description}
                      </p>
                    </div>
                  </div>
                  <Switch
                    id={type.key}
                    checked={isEnabled(type.key)}
                    onCheckedChange={() => togglePreference(type.key)}
                  />
                </div>
              ))}
          </div>
        </div>

        <Separator />

        {/* Notificações Importantes */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-blue-500" />
              <h3 className="text-lg font-semibold">Notificações Importantes</h3>
              <Badge variant={categoryColors.important}>
                {getEnabledCount('important')}/{getTotalCount('important')} ativas
              </Badge>
            </div>
          </div>
          
          <div className="space-y-3">
            {notificationTypes
              .filter(type => type.category === 'important')
              .map(type => (
                <div key={type.key} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 text-blue-600">
                      {type.icon}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={type.key} className="text-sm font-medium cursor-pointer">
                        {type.label}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {type.description}
                      </p>
                    </div>
                  </div>
                  <Switch
                    id={type.key}
                    checked={isEnabled(type.key)}
                    onCheckedChange={() => togglePreference(type.key)}
                  />
                </div>
              ))}
          </div>
        </div>

        <Separator />

        {/* Notificações Informativas */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-semibold">Notificações Informativas</h3>
              <Badge variant={categoryColors.informative}>
                {getEnabledCount('informative')}/{getTotalCount('informative')} ativas
              </Badge>
            </div>
          </div>
          
          <div className="space-y-3">
            {notificationTypes
              .filter(type => type.category === 'informative')
              .map(type => (
                <div key={type.key} className="flex items-center justify-between p-4 border rounded-lg bg-gray-50/50">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 text-gray-600">
                      {type.icon}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={type.key} className="text-sm font-medium cursor-pointer">
                        {type.label}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {type.description}
                      </p>
                    </div>
                  </div>
                  <Switch
                    id={type.key}
                    checked={isEnabled(type.key)}
                    onCheckedChange={() => togglePreference(type.key)}
                  />
                </div>
              ))}
          </div>
        </div>

        <Separator />

        {/* Botões de Ação */}
        <div className="flex justify-between items-center pt-4">
          <div className="text-sm text-muted-foreground">
            Total: {preferences.filter(p => p.enabled).length} notificações ativas
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={loadPreferences}
              disabled={loading || saving}
            >
              Recarregar
            </Button>
            <Button
              onClick={savePreferences}
              disabled={saving}
            >
              {saving ? 'Salvando...' : 'Salvar Preferências'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}