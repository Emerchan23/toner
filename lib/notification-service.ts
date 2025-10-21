import { getDb } from '@/lib/db'
import { toSaoPauloISO } from '@/lib/utils'

export interface NotificationRule {
  type: string
  title: string
  message: string
  priority: 'low' | 'medium' | 'high'
  checkFunction: () => Promise<boolean>
  getDetails?: () => Promise<any>
}

// Configurações padrão para os limites
const DEFAULT_THRESHOLDS = {
  HIGH_CONSUMPTION_PERCENT: 80,
  LOW_PRINTER_STOCK: 5,
  LOW_TONER_STOCK: 10,
  LOW_INK_STOCK: 10
}

// Função para verificar se o usuário tem preferência habilitada para um tipo de notificação
async function userHasNotificationEnabled(userId: number, notificationType: string): Promise<boolean> {
  try {
    const db = await getDb()
    const preferences = db.user_notification_preferences || []
    const userPrefs = preferences.find((pref: any) => pref.user_id === userId)
    
    if (!userPrefs) {
      // Se não há preferências definidas, assumir que todas estão habilitadas
      return true
    }
    
    // Mapear tipos de notificação para as preferências
    const typeMapping: { [key: string]: string } = {
      'low_stock': 'low_stock',
      'low_supply_stock': 'low_stock',
      'low_printer_stock': 'low_stock',
      'low_toner_stock': 'low_stock',
      'low_ink_stock': 'low_stock',
      'damaged_printer': 'printer_issues',
      'printer_offline': 'printer_issues',
      'printer_error': 'printer_issues',
      'high_consumption': 'consumption_alerts',
      'maintenance_due': 'maintenance_alerts',
      'forecast_alert': 'forecast_alerts',
      'report_ready': 'report_notifications'
    }
    
    const prefKey = typeMapping[notificationType] || notificationType
    return userPrefs[prefKey] === true || userPrefs[prefKey] === 1
  } catch (error) {
    console.error('Error checking user notification preferences:', error)
    return true // Em caso de erro, permitir notificação
  }
}

// Função para criar notificação no banco (com verificação de preferências)
async function createNotification(userId: number, type: string, title: string, message: string, priority: 'low' | 'medium' | 'high' = 'medium') {
  try {
    // Verificar se o usuário tem essa notificação habilitada
    const hasPreference = await userHasNotificationEnabled(userId, type)
    if (!hasPreference) {
      console.log(`Notification ${type} skipped for user ${userId} - disabled in preferences`)
      return
    }
    
    const db = await getDb()
    const notifications = db.notifications || []
    
    const newNotification = {
      id: Date.now().toString(),
      user_id: userId,
      type,
      title,
      message,
      priority,
      created_at: toSaoPauloISO(),
      read: false
    }
    
    notifications.push(newNotification)
    db.notifications = notifications
    
    // Salvar no arquivo
    const fs = require('fs')
    const path = require('path')
    const dbPath = path.resolve(process.cwd(), "..", "banco de dados", "supply-management.json")
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2))
  } catch (error) {
    console.error('Error creating notification:', error)
  }
}

// Função para criar notificação para todos os usuários ativos
async function createNotificationForAllUsers(type: string, title: string, message: string, priority: 'low' | 'medium' | 'high' = 'medium') {
  try {
    const db = await getDb()
    const users = db.users || []
    const activeUsers = users.filter((user: any) => user.active === true || user.active === 1)
    
    for (const user of activeUsers) {
      await createNotification(user.id, type, title, message, priority)
    }
  } catch (error) {
    console.error('Error creating notifications for all users:', error)
  }
}

// Configurações de frequência para diferentes tipos de notificação (em horas)
const NOTIFICATION_FREQUENCY = {
  'low_stock': 6,           // Estoque baixo: a cada 6 horas
  'printer_offline': 2,     // Impressoras offline: a cada 2 horas (crítico)
  'printer_issues': 8,      // Problemas de impressora: a cada 8 horas
  'high_consumption': 24,   // Alto consumo: uma vez por dia
  'maintenance_due': 48,    // Manutenção: a cada 2 dias
  'forecast_alert': 72,     // Previsões: a cada 3 dias
  'report_ready': 12,       // Relatórios: a cada 12 horas
  'default': 24             // Padrão: uma vez por dia
}

// Função para verificar se uma notificação similar já existe (evitar spam)
async function hasRecentNotification(type: string, customHours?: number): Promise<boolean> {
  try {
    const db = await getDb()
    const notifications = db.notifications || []
    
    // Usar frequência personalizada ou padrão do tipo
    const hours = customHours || NOTIFICATION_FREQUENCY[type] || NOTIFICATION_FREQUENCY.default
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000)
    
    const recentNotifications = notifications.filter((notification: any) => 
      notification.type === type && 
      new Date(notification.created_at) > cutoffTime
    )
    
    if (recentNotifications.length > 0) {
      console.log(`Notification ${type} skipped - recent notification found within ${hours} hours`)
      return true
    }
    
    return false
  } catch (error) {
    console.error('Error checking recent notifications:', error)
    return false
  }
}

// Função para limpar notificações antigas (manter apenas dos últimos 30 dias)
async function cleanupOldNotifications(): Promise<void> {
  try {
    const db = await getDb()
    const notifications = db.notifications || []
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    
    const recentNotifications = notifications.filter((notification: any) => 
      new Date(notification.created_at) > thirtyDaysAgo
    )
    
    if (recentNotifications.length !== notifications.length) {
      db.notifications = recentNotifications
      
      // Salvar no arquivo
      const fs = require('fs')
      const path = require('path')
      const dbPath = path.resolve(process.cwd(), "..", "banco de dados", "supply-management.json")
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2))
      
      console.log(`Cleaned up ${notifications.length - recentNotifications.length} old notifications`)
    }
  } catch (error) {
    console.error('Error cleaning up old notifications:', error)
  }
}

// 1. Verificar impressoras danificadas/com problemas e inoperantes
async function checkDamagedPrinters(): Promise<boolean> {
  try {
    if (await hasRecentNotification('printer_issues', 6)) return false
    
    const db = await getDb()
    const printers = db.printers || []
    
    console.log(`[DEBUG] Verificando status de ${printers.length} impressoras`)
    
    // Verificar impressoras inoperantes (crítico)
    const inoperativePrinters = printers.filter((printer: any) => {
      const isInoperative = printer.status === 'Inoperante' || printer.status === 'Offline' || printer.status === 'Fora de Serviço'
      if (isInoperative) {
        console.log(`[DEBUG] Impressora inoperante: ${printer.name || printer.model} - Status: ${printer.status}`)
      }
      return isInoperative
    })
    
    // Verificar impressoras danificadas/em manutenção
    const damagedPrinters = printers.filter((printer: any) => {
      const isDamaged = printer.status === 'Danificada' || printer.status === 'Em Manutenção'
      if (isDamaged) {
        console.log(`[DEBUG] Impressora com problemas: ${printer.name || printer.model} - Status: ${printer.status}`)
      }
      return isDamaged
    })
    
    console.log(`[DEBUG] Encontradas: ${inoperativePrinters.length} inoperantes, ${damagedPrinters.length} com problemas`)
    
    // Priorizar impressoras inoperantes (crítico)
    if (inoperativePrinters.length > 0) {
      const printerNames = inoperativePrinters.map(p => p.name || p.model || 'Impressora').join(', ')
      console.log(`[DEBUG] Criando notificação crítica para impressoras inoperantes: ${printerNames}`)
      await createNotificationForAllUsers(
        'printer_offline',
        'CRÍTICO: Impressoras Inoperantes',
        `${inoperativePrinters.length} impressora(s) inoperante(s): ${printerNames}. Verificação urgente necessária!`,
        'high'
      )
      return true
    } else if (damagedPrinters.length > 0) {
      const printerNames = damagedPrinters.map(p => p.name || p.model || 'Impressora').join(', ')
      console.log(`[DEBUG] Criando notificação para impressoras com problemas: ${printerNames}`)
      await createNotificationForAllUsers(
        'printer_issues',
        'Impressoras com Problemas',
        `${damagedPrinters.length} impressora(s) com problemas: ${printerNames}. Manutenção necessária.`,
        'high'
      )
      return true
    }
    
    console.log(`[DEBUG] Nenhum problema de impressora encontrado`)
    return false
  } catch (error) {
    console.error('Error checking damaged printers:', error)
    return false
  }
}

// 2. Verificar alto consumo de toner/tinta
async function checkHighConsumption(): Promise<boolean> {
  try {
    if (await hasRecentNotification('high_consumption', 12)) return false
    
    const db = await getDb()
    const movements = db.movements || []
    const supplies = db.supplies || []
    
    console.log(`[DEBUG] Verificando consumo de ${movements.length} movimentações`)
    
    // Verificar consumo dos últimos 30 dias
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    
    const recentMovements = movements.filter((movement: any) => {
      const isExit = movement.type === 'saida' || movement.movement_type === 'saida'
      const isRecent = new Date(movement.movement_date || movement.created_at) > thirtyDaysAgo
      return isExit && isRecent
    })
    
    console.log(`[DEBUG] Movimentações de saída dos últimos 30 dias: ${recentMovements.length}`)
    
    const consumptionBySupply = recentMovements.reduce((acc: any, movement: any) => {
      const supplyId = movement.supply_id
      if (!acc[supplyId]) {
        acc[supplyId] = 0
      }
      acc[supplyId] += parseInt(movement.quantity) || 0
      return acc
    }, {})
    
    console.log(`[DEBUG] Consumo por suprimento:`, consumptionBySupply)
    
    // Considerar alto consumo quando > 20 unidades em 30 dias
    const HIGH_CONSUMPTION_THRESHOLD = 20
    
    const highConsumption = Object.entries(consumptionBySupply)
      .filter(([_, total]: [string, any]) => total > HIGH_CONSUMPTION_THRESHOLD)
      .map(([supplyId, total]: [string, any]) => {
        const supply = supplies.find((s: any) => s.id === supplyId)
        return { nome: supply?.name || 'Desconhecido', total_consumo: total }
      })
      .slice(0, 5)
    
    console.log(`[DEBUG] Alto consumo encontrado: ${highConsumption.length} itens`)
    
    if (highConsumption.length > 0) {
      const items = highConsumption.map(item => `${item.nome} (${item.total_consumo} unidades)`).join(', ')
      
      console.log(`[DEBUG] Criando notificação de alto consumo: ${items}`)
      await createNotificationForAllUsers(
        'high_consumption',
        'Alto Consumo Detectado',
        `Alto consumo detectado nos últimos 30 dias: ${items}`,
        'medium'
      )
      return true
    }
    
    console.log(`[DEBUG] Nenhum alto consumo detectado`)
    return false
  } catch (error) {
    console.error('Error checking high consumption:', error)
    return false
  }
}

// 3. Verificar estoque baixo de suprimentos (incluindo verificação crítica ≤2)
async function checkLowSupplyStock(): Promise<boolean> {
  try {
    if (await hasRecentNotification('low_supply_stock', 6)) return false
    
    const db = await getDb()
    const supplies = db.supplies || []
    
    console.log(`[DEBUG] Verificando estoque de ${supplies.length} suprimentos`)
    
    // Verificar estoque crítico (≤2 unidades)
    const criticalStockSupplies = supplies.filter((supply: any) => {
      const currentStock = supply.current_stock !== undefined ? supply.current_stock : supply.quantity || 0
      const isCritical = currentStock <= 2
      if (isCritical) {
        console.log(`[DEBUG] Estoque crítico encontrado: ${supply.name} - ${currentStock} unidades`)
      }
      return isCritical
    })
    
    // Verificar estoque baixo normal (current_stock < min_stock)
    const lowStockSupplies = supplies.filter((supply: any) => {
      const currentStock = supply.current_stock !== undefined ? supply.current_stock : supply.quantity || 0
      const minStock = supply.min_stock || 5
      const isLowStock = currentStock < minStock && currentStock > 2
      if (isLowStock) {
        console.log(`[DEBUG] Estoque baixo encontrado: ${supply.name} - ${currentStock}/${minStock} unidades`)
      }
      return isLowStock
    })
    
    console.log(`[DEBUG] Encontrados: ${criticalStockSupplies.length} críticos, ${lowStockSupplies.length} baixos`)
    
    // Priorizar notificações críticas
    if (criticalStockSupplies.length > 0) {
      const items = criticalStockSupplies.map((item: any) => `${item.name} (${item.current_stock || item.quantity || 0} unidades)`).join(', ')
      
      console.log(`[DEBUG] Criando notificação crítica: ${items}`)
      await createNotificationForAllUsers(
        'low_stock',
        'CRÍTICO: Estoque Muito Baixo',
        `Estoque crítico (≤2 unidades): ${items}. Ação imediata necessária!`,
        'high'
      )
      return true
    } else if (lowStockSupplies.length > 0) {
      const items = lowStockSupplies.map((item: any) => `${item.name} (${item.current_stock || item.quantity || 0}/${item.min_stock} unidades)`).join(', ')
      
      console.log(`[DEBUG] Criando notificação de estoque baixo: ${items}`)
      await createNotificationForAllUsers(
        'low_stock',
        'Estoque Baixo - Suprimentos',
        `Estoque baixo de suprimentos: ${items}`,
        'medium'
      )
      return true
    }
    
    console.log(`[DEBUG] Nenhum problema de estoque encontrado`)
    return false
  } catch (error) {
    console.error('Error checking low supply stock:', error)
    return false
  }
}

// 4. Verificar estoque baixo de impressoras
async function checkLowPrinterStock(): Promise<boolean> {
  try {
    if (await hasRecentNotification('low_printer_stock', 24)) return false
    
    const db = await getDb()
    const printers = db.printers || []
    
    const lowStockPrinters = printers.filter((printer: any) => 
      printer.stock_quantity !== undefined && 
      printer.stock_quantity <= DEFAULT_THRESHOLDS.LOW_PRINTER_STOCK
    )
    
    if (lowStockPrinters.length > 0) {
      const items = lowStockPrinters.map((item: any) => `${item.name} (${item.stock_quantity} unidades)`).join(', ')
      
      await createNotificationForAllUsers(
        'low_printer_stock',
        'Estoque Baixo - Impressoras',
        `Estoque baixo de impressoras: ${items}`,
        'medium'
      )
      return true
    }
    
    return false
  } catch (error) {
    console.error('Error checking low printer stock:', error)
    return false
  }
}

// 4. Verificar estoque baixo de toners
async function checkLowTonerStock(): Promise<boolean> {
  try {
    if (await hasRecentNotification('low_toner_stock', 24)) return false
    
    const db = await getDb()
    const supplies = db.supplies || []
    
    const lowTonerStock = supplies.filter((supply: any) => 
      supply.type === 'Toner' && 
      supply.current_stock <= DEFAULT_THRESHOLDS.LOW_TONER_STOCK
    )
    
    if (lowTonerStock.length > 0) {
      const items = lowTonerStock.map((item: any) => `${item.name} (${item.current_stock} unidades)`).join(', ')
      
      await createNotificationForAllUsers(
        'low_toner_stock',
        'Estoque Baixo - Toners',
        `Estoque baixo de toners: ${items}`,
        'medium'
      )
      return true
    }
    
    return false
  } catch (error) {
    console.error('Error checking low toner stock:', error)
    return false
  }
}

// 5. Verificar estoque baixo de tintas
async function checkLowInkStock(): Promise<boolean> {
  try {
    if (await hasRecentNotification('low_ink_stock', 24)) return false
    
    const db = await getDb()
    const supplies = db.supplies || []
    
    const lowInkStock = supplies.filter((supply: any) => 
      supply.type === 'Tinta' && 
      supply.current_stock <= DEFAULT_THRESHOLDS.LOW_INK_STOCK
    )
    
    if (lowInkStock.length > 0) {
      const items = lowInkStock.map((item: any) => `${item.name} (${item.current_stock} unidades)`).join(', ')
      
      await createNotificationForAllUsers(
        'low_ink_stock',
        'Estoque Baixo - Tintas',
        `Estoque baixo de tintas: ${items}`,
        'medium'
      )
      return true
    }
    
    return false
  } catch (error) {
    console.error('Error checking low ink stock:', error)
    return false
  }
}

// Função principal para executar todas as verificações
export async function runNotificationChecks(): Promise<void> {
  console.log('Running notification checks...')
  
  try {
    // Limpar notificações antigas primeiro
    await cleanupOldNotifications()
    
    const checks = [
      checkDamagedPrinters,
      checkLowSupplyStock, // Inclui verificação crítica ≤2
      checkHighConsumption,
      checkLowPrinterStock,
      checkLowTonerStock,
      checkLowInkStock
    ]
    
    const results = await Promise.allSettled(checks.map(check => check()))
    
    let successCount = 0
    let notificationCount = 0
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successCount++
        if (result.value) {
          notificationCount++
        }
      } else {
        console.error(`Check ${index + 1} failed:`, result.reason)
      }
    })
    
    console.log(`Notification checks completed: ${successCount}/${checks.length} successful, ${notificationCount} notifications created`)
  } catch (error) {
    console.error('Error running notification checks:', error)
  }
}

// Função para executar verificações em intervalos regulares
export function startNotificationService(intervalMinutes: number = 60): NodeJS.Timeout {
  console.log(`Starting notification service with ${intervalMinutes} minute intervals`)
  
  // Executar uma vez imediatamente
  runNotificationChecks()
  
  // Configurar intervalo
  return setInterval(() => {
    runNotificationChecks()
  }, intervalMinutes * 60 * 1000)
}

// Função para parar o serviço
export function stopNotificationService(intervalId: NodeJS.Timeout): void {
  clearInterval(intervalId)
  console.log('Notification service stopped')
}

// Função para executar verificação manual (para testes)
export async function runManualCheck(type?: string): Promise<void> {
  console.log(`Running manual notification check${type ? ` for ${type}` : ''}...`)
  
  const checks: { [key: string]: () => Promise<boolean> } = {
    'printer_issues': checkDamagedPrinters,
    'low_stock': checkLowSupplyStock,
    'high_consumption': checkHighConsumption,
    'low_printer_stock': checkLowPrinterStock,
    'low_toner_stock': checkLowTonerStock,
    'low_ink_stock': checkLowInkStock
  }
  
  if (type && checks[type]) {
    const result = await checks[type]()
    console.log(`Manual check for ${type} completed: ${result ? 'notification created' : 'no notification needed'}`)
  } else {
    await runNotificationChecks()
  }
}