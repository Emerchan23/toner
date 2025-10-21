'use client'

import { useState, useEffect } from 'react'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Bell, Users, Building2, Plus, Trash2, Edit, Clock, AlertCircle, Settings, CheckCircle } from 'lucide-react'
import NotificationBell from '@/components/NotificationBell'
import NotificationSettings from '@/components/NotificationSettings'
import { getCurrentDateTimeSP, formatDateTimeBR, getTimezoneInfo } from '@/lib/utils'

interface User {
  id: number
  username: string
  email: string
  role: string
  active: boolean
  created_at: string
  updated_at: string
}

interface NotificationSetting {
  id: number
  type: string
  enabled: boolean
  threshold_value?: number
  description: string
}

interface Company {
  id?: number
  name: string
  cnpj?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  website?: string
  responsible_name?: string
  responsible_email?: string
  responsible_phone?: string
  logo_url?: string
  created_at?: string
  updated_at?: string
}

export default function ConfiguracoesPage() {
  const [users, setUsers] = useState<User[]>([])
  const [notificationSettings, setNotificationSettings] = useState<NotificationSetting[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  // User form state
  const [userForm, setUserForm] = useState({
    username: '',
    email: '',
    password: '',
    role: 'user'
  })
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false)

  // Company state
  const [company, setCompany] = useState<Company | null>(null)
  const [companyForm, setCompanyForm] = useState<Company>({
    name: '',
    cnpj: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    phone: '',
    email: '',
    website: '',
    responsible_name: '',
    responsible_email: '',
    responsible_phone: '',
    logo_url: ''
  })
  const [companyLoading, setCompanyLoading] = useState(false)

  // DateTime settings state
  const [currentTime, setCurrentTime] = useState<Date>(new Date())
  const [timezoneInfo, setTimezoneInfo] = useState<any>(null)
  const [manualTimeOffset, setManualTimeOffset] = useState<number>(0)
  const [selectedTimezone, setSelectedTimezone] = useState<string>('America/Sao_Paulo')

  // Load current user and check if admin
  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const response = await fetch('/api/auth/me')
        if (response.ok) {
          const data = await response.json()
          setCurrentUser(data.user)
        }
      } catch (error) {
        console.error('Error loading current user:', error)
      }
    }
    loadCurrentUser()
  }, [])

  // Update current time every second
  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(getCurrentDateTimeSP())
      setTimezoneInfo(getTimezoneInfo())
    }
    
    updateTime() // Initial update
    const interval = setInterval(updateTime, 1000)
    
    return () => clearInterval(interval)
  }, [])

  // Load users (admin only)
  const loadUsers = async () => {
    if (!currentUser || currentUser.role !== 'admin') return
    
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users || [])
      }
    } catch (error) {
      console.error('Error loading users:', error)
      setError('Erro ao carregar usuários')
    }
  }

  // Load notification settings
  const loadNotificationSettings = async () => {
    try {
      // For now, we'll use static settings since we don't have a specific API for notification settings
      const defaultSettings: NotificationSetting[] = [
        {
          id: 1,
          type: 'damaged_printer',
          enabled: true,
          description: 'Notificar quando impressoras estiverem danificadas ou com problemas'
        },
        {
          id: 2,
          type: 'high_consumption',
          enabled: true,
          threshold_value: 80,
          description: 'Notificar quando consumo de toner/tinta for alto (% do limite)'
        },
        {
          id: 3,
          type: 'low_printer_stock',
          enabled: true,
          threshold_value: 5,
          description: 'Notificar quando estoque de impressoras estiver baixo (quantidade mínima)'
        },
        {
          id: 4,
          type: 'low_toner_stock',
          enabled: true,
          threshold_value: 10,
          description: 'Notificar quando estoque de toners estiver baixo (quantidade mínima)'
        },
        {
          id: 5,
          type: 'low_ink_stock',
          enabled: true,
          threshold_value: 10,
          description: 'Notificar quando estoque de tintas estiver baixo (quantidade mínima)'
        }
      ]
      setNotificationSettings(defaultSettings)
    } catch (error) {
      console.error('Error loading notification settings:', error)
    }
  }

  // Load company data
  const loadCompany = async () => {
    try {
      const response = await fetch('/api/company')
      if (response.ok) {
        const data = await response.json()
        if (data.company) {
          setCompany(data.company)
          setCompanyForm(data.company)
        }
      }
    } catch (error) {
      console.error('Error loading company:', error)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([
        loadUsers(),
        loadNotificationSettings(),
        loadCompany()
      ])
      setLoading(false)
    }
    
    if (currentUser) {
      loadData()
    }
  }, [currentUser])

  // Handle user form submission
  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    // Frontend validation for duplicate users
    if (!editingUser) {
      // Check for duplicate username
      const duplicateUsername = users.find(user => 
        user.username.toLowerCase() === userForm.username.toLowerCase()
      )
      if (duplicateUsername) {
        setError('Nome de usuário já existe. Escolha outro nome de usuário.')
        return
      }

      // Check for duplicate email
      const duplicateEmail = users.find(user => 
        user.email.toLowerCase() === userForm.email.toLowerCase()
      )
      if (duplicateEmail) {
        setError('Email já existe. Escolha outro email.')
        return
      }
    } else {
      // When editing, check duplicates excluding the current user
      const duplicateUsername = users.find(user => 
        user.id !== editingUser.id && 
        user.username.toLowerCase() === userForm.username.toLowerCase()
      )
      if (duplicateUsername) {
        setError('Nome de usuário já existe. Escolha outro nome de usuário.')
        return
      }

      const duplicateEmail = users.find(user => 
        user.id !== editingUser.id && 
        user.email.toLowerCase() === userForm.email.toLowerCase()
      )
      if (duplicateEmail) {
        setError('Email já existe. Escolha outro email.')
        return
      }
    }

    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users'
      const method = editingUser ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userForm),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(editingUser ? 'Usuário atualizado com sucesso!' : 'Usuário criado com sucesso!')
        setIsUserDialogOpen(false)
        setUserForm({ username: '', email: '', password: '', role: 'user' })
        setEditingUser(null)
        loadUsers()
      } else {
        setError(data.error || 'Erro ao salvar usuário')
      }
    } catch (error) {
      console.error('Error saving user:', error)
      setError('Erro de conexão')
    }
  }

  // Handle user edit
  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setUserForm({
      username: user.username,
      email: user.email,
      password: '',
      role: user.role
    })
    setIsUserDialogOpen(true)
  }

  // Handle user toggle active
  const handleToggleUserActive = async (userId: number, currentActive: boolean) => {
    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ active: !currentActive }),
      })

      if (response.ok) {
        setSuccess(`Usuário ${!currentActive ? 'ativado' : 'desativado'} com sucesso!`)
        loadUsers()
      } else {
        const data = await response.json()
        setError(data.error || 'Erro ao atualizar usuário')
      }
    } catch (error) {
      console.error('Error toggling user active:', error)
      setError('Erro de conexão')
    }
  }

  // Handle notification setting toggle
  const handleToggleNotificationSetting = (settingId: number) => {
    setNotificationSettings(prev =>
      prev.map(setting =>
        setting.id === settingId
          ? { ...setting, enabled: !setting.enabled }
          : setting
      )
    )
    setSuccess('Configuração de notificação atualizada!')
  }

  // Handle notification threshold change
  const handleThresholdChange = (settingId: number, value: number) => {
    setNotificationSettings(prev =>
      prev.map(setting =>
        setting.id === settingId
          ? { ...setting, threshold_value: value }
          : setting
      )
    )
  }

  const updateNotificationSetting = async (id: number, enabled: boolean, threshold_value?: number) => {
    try {
      // Update the local state for now
      setNotificationSettings(prev => 
        prev.map(setting => 
          setting.id === id 
            ? { ...setting, enabled, threshold_value } 
            : setting
        )
      )
      setSuccess('Configuração de notificação atualizada com sucesso!')
      setTimeout(() => setSuccess(''), 3000)
    } catch (error) {
      console.error('Error updating notification setting:', error)
      setError('Erro ao atualizar configuração de notificação')
      setTimeout(() => setError(''), 3000)
    }
  }

  // Company form handlers
  const handleCompanySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCompanyLoading(true)
    setError('')
    setSuccess('')

    try {
      const method = company ? 'PUT' : 'POST'
      const response = await fetch('/api/company', {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(companyForm),
      })

      const data = await response.json()

      if (response.ok) {
        setCompany(data.company)
        setCompanyForm(data.company)
        setSuccess(company ? 'Dados da empresa atualizados com sucesso!' : 'Empresa cadastrada com sucesso!')
        setTimeout(() => setSuccess(''), 3000)
      } else {
        setError(data.error || 'Erro ao salvar dados da empresa')
        setTimeout(() => setError(''), 3000)
      }
    } catch (error) {
      console.error('Error saving company:', error)
      setError('Erro ao salvar dados da empresa')
      setTimeout(() => setError(''), 3000)
    } finally {
      setCompanyLoading(false)
    }
  }

  const handleCompanyInputChange = (field: keyof Company, value: string) => {
    setCompanyForm(prev => ({
      ...prev,
      [field]: value
    }))
  }

  if (loading) {
    return (
      <div className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold text-foreground">Configurações</h1>
          <div className="ml-auto">
            <NotificationBell />
          </div>
        </header>
        <div className="flex-1 p-6">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold text-foreground">Configurações</h1>
        <div className="ml-auto">
          <NotificationBell />
        </div>
      </header>

      <div className="flex-1 p-6">
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-4 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">{success}</AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="notifications" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Notificações
            </TabsTrigger>
            <TabsTrigger value="datetime" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Data e Hora
            </TabsTrigger>
            {currentUser?.role === 'admin' && (
              <TabsTrigger value="users" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Usuários
              </TabsTrigger>
            )}
            <TabsTrigger value="company" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Empresa
            </TabsTrigger>
          </TabsList>

          {/* Notification Settings Tab */}
          <TabsContent value="notifications">
            <NotificationSettings />
          </TabsContent>

          {/* DateTime Settings Tab */}
          <TabsContent value="datetime">
            <Card>
              <CardHeader>
                <CardTitle>Configurações de Data e Hora</CardTitle>
                <CardDescription>
                  Configure o fuso horário e visualize o horário atual do sistema
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Horário Atual */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h3 className="text-lg font-medium text-blue-900 mb-2">Horário Atual do Sistema</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-blue-800">Data e Hora (São Paulo)</Label>
                      <p className="text-2xl font-mono text-blue-900">
                        {timezoneInfo ? formatDateTimeBR(timezoneInfo.currentTime) : 'Carregando...'}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-blue-800">Fuso Horário</Label>
                      <p className="text-lg text-blue-900">
                        {timezoneInfo ? timezoneInfo.timezone : 'America/Sao_Paulo'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Configurações de Fuso Horário */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Configurações de Fuso Horário</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="timezone-select">Fuso Horário</Label>
                      <Select value={selectedTimezone} onValueChange={setSelectedTimezone}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o fuso horário" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="America/Sao_Paulo">São Paulo (GMT-3)</SelectItem>
                          <SelectItem value="America/Rio_Branco">Acre (GMT-5)</SelectItem>
                          <SelectItem value="America/Manaus">Amazonas (GMT-4)</SelectItem>
                          <SelectItem value="America/Cuiaba">Mato Grosso (GMT-4)</SelectItem>
                          <SelectItem value="America/Campo_Grande">Mato Grosso do Sul (GMT-4)</SelectItem>
                          <SelectItem value="America/Fortaleza">Ceará (GMT-3)</SelectItem>
                          <SelectItem value="America/Recife">Pernambuco (GMT-3)</SelectItem>
                          <SelectItem value="America/Bahia">Bahia (GMT-3)</SelectItem>
                          <SelectItem value="UTC">UTC (GMT+0)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="manual-offset">Ajuste Manual (minutos)</Label>
                      <Input
                        id="manual-offset"
                        type="number"
                        value={manualTimeOffset}
                        onChange={(e) => setManualTimeOffset(parseInt(e.target.value) || 0)}
                        placeholder="0"
                        className="w-full"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Ajuste fino em minutos (positivo = adiantar, negativo = atrasar)
                      </p>
                    </div>
                  </div>
                </div>

                {/* Informações Técnicas */}
                <div className="p-4 bg-gray-50 border rounded-lg">
                  <h4 className="font-medium mb-2">Informações Técnicas</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <Label className="text-gray-600">Horário UTC</Label>
                      <p className="font-mono">{timezoneInfo ? timezoneInfo.utcTime : 'Carregando...'}</p>
                    </div>
                    <div>
                      <Label className="text-gray-600">Offset do Fuso</Label>
                      <p className="font-mono">{timezoneInfo ? `${timezoneInfo.offset} minutos` : 'Carregando...'}</p>
                    </div>
                  </div>
                </div>

                {/* Botões de Ação */}
                <div className="flex gap-4 pt-4 border-t">
                  <Button
                    onClick={() => {
                      // Aplicar configurações de fuso horário
                      setSuccess('Configurações de fuso horário aplicadas com sucesso!')
                      // Aqui você pode implementar a lógica para salvar as configurações
                    }}
                    className="flex-1"
                  >
                    Aplicar Configurações
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedTimezone('America/Sao_Paulo')
                      setManualTimeOffset(0)
                    }}
                  >
                    Restaurar Padrão
                  </Button>
                </div>

                {/* Aviso Importante */}
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Importante:</strong> Todas as movimentações, relatórios e timestamps do sistema 
                    serão gerados usando o fuso horário configurado. Certifique-se de que está correto 
                    antes de aplicar as alterações.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Management Tab (Admin Only) */}
          {currentUser?.role === 'admin' && (
            <TabsContent value="users">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Gerenciamento de Usuários</CardTitle>
                      <CardDescription>
                        Gerencie usuários do sistema, suas permissões e status
                      </CardDescription>
                    </div>
                    <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
                      <DialogTrigger asChild>
                        <Button onClick={() => {
                          setEditingUser(null)
                          setUserForm({ username: '', email: '', password: '', role: 'user' })
                        }}>
                          <Plus className="h-4 w-4 mr-2" />
                          Novo Usuário
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>
                            {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
                          </DialogTitle>
                          <DialogDescription>
                            {editingUser 
                              ? 'Atualize as informações do usuário'
                              : 'Preencha os dados para criar um novo usuário'
                            }
                          </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleUserSubmit}>
                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="username">Nome de usuário</Label>
                              <Input
                                id="username"
                                value={userForm.username}
                                onChange={(e) => setUserForm(prev => ({ ...prev, username: e.target.value }))}
                                required
                              />
                            </div>
                            <div>
                              <Label htmlFor="email">Email</Label>
                              <Input
                                id="email"
                                type="email"
                                value={userForm.email}
                                onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                                required
                              />
                            </div>
                            <div>
                              <Label htmlFor="password">
                                {editingUser ? 'Nova senha (deixe em branco para manter)' : 'Senha'}
                              </Label>
                              <Input
                                id="password"
                                type="password"
                                value={userForm.password}
                                onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                                required={!editingUser}
                              />
                            </div>
                            <div>
                              <Label htmlFor="role">Função</Label>
                              <Select value={userForm.role} onValueChange={(value) => setUserForm(prev => ({ ...prev, role: value }))}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="user">Usuário</SelectItem>
                                  <SelectItem value="admin">Administrador</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <DialogFooter className="mt-6">
                            <Button type="button" variant="outline" onClick={() => setIsUserDialogOpen(false)}>
                              Cancelar
                            </Button>
                            <Button type="submit">
                              {editingUser ? 'Atualizar' : 'Criar'}
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Usuário</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Função</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Criado em</TableHead>
                        <TableHead>Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">{user.username}</TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>
                            <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                              {user.role === 'admin' ? 'Admin' : 'Usuário'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={user.active ? 'default' : 'destructive'}>
                              {user.active ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(user.created_at).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditUser(user)}
                      title="Editar usuário"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    {user.username !== 'admin' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleUserActive(user.id, user.active)}
                        className={user.active ? 'text-red-600 hover:text-red-700' : 'text-green-600 hover:text-green-700'}
                        title={user.active ? 'Desativar usuário' : 'Ativar usuário'}
                      >
                        {user.active ? <Trash2 className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                      </Button>
                    )}
                  </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Company Tab */}
          <TabsContent value="company">
            <Card>
              <CardHeader>
                <CardTitle>Dados da Empresa</CardTitle>
                <CardDescription>
                  {company ? 'Atualize as informações da sua empresa' : 'Cadastre os dados da sua empresa'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCompanySubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Nome da Empresa */}
                    <div className="md:col-span-2">
                      <Label htmlFor="company-name">Nome da Empresa *</Label>
                      <Input
                        id="company-name"
                        value={companyForm.name}
                        onChange={(e) => handleCompanyInputChange('name', e.target.value)}
                        placeholder="Digite o nome da empresa"
                        required
                      />
                    </div>

                    {/* CNPJ */}
                    <div>
                      <Label htmlFor="company-cnpj">CNPJ</Label>
                      <Input
                        id="company-cnpj"
                        value={companyForm.cnpj || ''}
                        onChange={(e) => handleCompanyInputChange('cnpj', e.target.value)}
                        placeholder="00.000.000/0000-00"
                      />
                    </div>

                    {/* Email */}
                    <div>
                      <Label htmlFor="company-email">Email *</Label>
                      <Input
                        id="company-email"
                        type="email"
                        value={companyForm.email || ''}
                        onChange={(e) => handleCompanyInputChange('email', e.target.value)}
                        placeholder="contato@empresa.com"
                        required
                      />
                    </div>

                    {/* Telefone */}
                    <div>
                      <Label htmlFor="company-phone">Telefone</Label>
                      <Input
                        id="company-phone"
                        value={companyForm.phone || ''}
                        onChange={(e) => handleCompanyInputChange('phone', e.target.value)}
                        placeholder="(11) 99999-9999"
                      />
                    </div>

                    {/* Website */}
                    <div>
                      <Label htmlFor="company-website">Website</Label>
                      <Input
                        id="company-website"
                        value={companyForm.website || ''}
                        onChange={(e) => handleCompanyInputChange('website', e.target.value)}
                        placeholder="https://www.empresa.com"
                      />
                    </div>

                    {/* Endereço */}
                    <div className="md:col-span-2">
                      <Label htmlFor="company-address">Endereço</Label>
                      <Input
                        id="company-address"
                        value={companyForm.address || ''}
                        onChange={(e) => handleCompanyInputChange('address', e.target.value)}
                        placeholder="Rua, número, complemento"
                      />
                    </div>

                    {/* Cidade */}
                    <div>
                      <Label htmlFor="company-city">Cidade</Label>
                      <Input
                        id="company-city"
                        value={companyForm.city || ''}
                        onChange={(e) => handleCompanyInputChange('city', e.target.value)}
                        placeholder="São Paulo"
                      />
                    </div>

                    {/* Estado */}
                    <div>
                      <Label htmlFor="company-state">Estado</Label>
                      <Input
                        id="company-state"
                        value={companyForm.state || ''}
                        onChange={(e) => handleCompanyInputChange('state', e.target.value)}
                        placeholder="SP"
                        maxLength={2}
                      />
                    </div>

                    {/* CEP */}
                    <div>
                      <Label htmlFor="company-zip">CEP</Label>
                      <Input
                        id="company-zip"
                        value={companyForm.zip_code || ''}
                        onChange={(e) => handleCompanyInputChange('zip_code', e.target.value)}
                        placeholder="00000-000"
                      />
                    </div>

                    {/* Logo URL */}
                    <div>
                      <Label htmlFor="company-logo">URL do Logo</Label>
                      <Input
                        id="company-logo"
                        value={companyForm.logo_url || ''}
                        onChange={(e) => handleCompanyInputChange('logo_url', e.target.value)}
                        placeholder="https://exemplo.com/logo.png"
                      />
                    </div>
                  </div>

                  {/* Dados do Responsável */}
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium mb-4">Dados do Responsável</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Nome do Responsável */}
                      <div>
                        <Label htmlFor="responsible-name">Nome do Responsável</Label>
                        <Input
                          id="responsible-name"
                          value={companyForm.responsible_name || ''}
                          onChange={(e) => handleCompanyInputChange('responsible_name', e.target.value)}
                          placeholder="Nome completo"
                        />
                      </div>

                      {/* Email do Responsável */}
                      <div>
                        <Label htmlFor="responsible-email">Email do Responsável</Label>
                        <Input
                          id="responsible-email"
                          type="email"
                          value={companyForm.responsible_email || ''}
                          onChange={(e) => handleCompanyInputChange('responsible_email', e.target.value)}
                          placeholder="responsavel@empresa.com"
                        />
                      </div>

                      {/* Telefone do Responsável */}
                      <div>
                        <Label htmlFor="responsible-phone">Telefone do Responsável</Label>
                        <Input
                          id="responsible-phone"
                          value={companyForm.responsible_phone || ''}
                          onChange={(e) => handleCompanyInputChange('responsible_phone', e.target.value)}
                          placeholder="(11) 99999-9999"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Botões de Ação */}
                  <div className="flex justify-end gap-4 pt-6 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        if (company) {
                          setCompanyForm(company)
                        } else {
                          setCompanyForm({
                            name: '',
                            cnpj: '',
                            address: '',
                            city: '',
                            state: '',
                            zip_code: '',
                            phone: '',
                            email: '',
                            website: '',
                            responsible_name: '',
                            responsible_email: '',
                            responsible_phone: '',
                            logo_url: ''
                          })
                        }
                      }}
                    >
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={companyLoading}>
                      {companyLoading ? 'Salvando...' : (company ? 'Atualizar Dados' : 'Cadastrar Empresa')}
                    </Button>
                  </div>
                </form>

                {/* Informações da Empresa Cadastrada */}
                {company && (
                  <div className="mt-8 p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium mb-2">Empresa Cadastrada</h4>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p><strong>Nome:</strong> {company.name}</p>
                      {company.cnpj && <p><strong>CNPJ:</strong> {company.cnpj}</p>}
                      {company.email && <p><strong>Email:</strong> {company.email}</p>}
                      {company.phone && <p><strong>Telefone:</strong> {company.phone}</p>}
                      {company.address && (
                        <p><strong>Endereço:</strong> {company.address}
                          {company.city && `, ${company.city}`}
                          {company.state && ` - ${company.state}`}
                          {company.zip_code && ` - ${company.zip_code}`}
                        </p>
                      )}
                      {company.responsible_name && <p><strong>Responsável:</strong> {company.responsible_name}</p>}
                      <p><strong>Cadastrado em:</strong> {company.created_at ? new Date(company.created_at).toLocaleDateString('pt-BR') : 'N/A'}</p>
                      {company.updated_at && company.updated_at !== company.created_at && (
                        <p><strong>Última atualização:</strong> {new Date(company.updated_at).toLocaleDateString('pt-BR')}</p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}