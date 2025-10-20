import { getDb } from '@/lib/db'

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

// Função para criar notificação no banco
async function createNotification(userId: number, type: string, title: string, message: string, priority: 'low' | 'medium' | 'high' = 'medium') {
  try {
    const db = await getDb()
    const notifications = db.notifications || []
    
    const newNotification = {
      id: Date.now().toString(),
      user_id: userId,
      type,
      title,
      message,
      priority,
      created_at: new Date().toISOString(),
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

// Função para verificar se uma notificação similar já existe (evitar spam)
async function hasRecentNotification(type: string, hours: number = 24): Promise<boolean> {
  try {
    const db = await getDb()
    const notifications = db.notifications || []
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000)
    
    const recentNotifications = notifications.filter((notification: any) => 
      notification.type === type && 
      new Date(notification.created_at) > cutoffTime
    )
    
    return recentNotifications.length > 0
  } catch (error) {
    console.error('Error checking recent notifications:', error)
    return false
  }
}

// 1. Verificar impressoras danificadas/com problemas
async function checkDamagedPrinters(): Promise<boolean> {
  try {
    if (await hasRecentNotification('damaged_printer', 6)) return false
    
    const db = await getDb()
    const printers = db.printers || []
    const damagedPrinters = printers.filter((printer: any) => 
      printer.status === 'Danificada' || printer.status === 'Em Manutenção'
    )
    
    if (damagedPrinters.length > 0) {
      await createNotificationForAllUsers(
        'damaged_printer',
        'Impressoras com Problemas',
        `${damagedPrinters.length} impressora(s) estão danificadas ou em manutenção e precisam de atenção.`,
        'high'
      )
      return true
    }
    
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
    
    // Verificar consumo dos últimos 30 dias
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    
    const recentMovements = movements.filter((movement: any) => 
      movement.movement_type === 'saida' && 
      new Date(movement.movement_date) > thirtyDaysAgo
    )
    
    const consumptionBySupply = recentMovements.reduce((acc: any, movement: any) => {
      if (!acc[movement.supply_id]) {
        acc[movement.supply_id] = 0
      }
      acc[movement.supply_id] += movement.quantity
      return acc
    }, {})
    
    const highConsumption = Object.entries(consumptionBySupply)
      .filter(([_, total]: [string, any]) => total > DEFAULT_THRESHOLDS.HIGH_CONSUMPTION_PERCENT)
      .map(([supplyId, total]: [string, any]) => {
        const supply = supplies.find((s: any) => s.id === supplyId)
        return { nome: supply?.name || 'Desconhecido', total_consumo: total }
      })
      .slice(0, 5)
    
    if (highConsumption.length > 0) {
      const items = highConsumption.map(item => `${item.nome} (${item.total_consumo} unidades)`).join(', ')
      
      await createNotificationForAllUsers(
        'high_consumption',
        'Alto Consumo Detectado',
        `Alto consumo detectado nos últimos 30 dias: ${items}`,
        'medium'
      )
      return true
    }
    
    return false
  } catch (error) {
    console.error('Error checking high consumption:', error)
    return false
  }
}

// 3. Verificar estoque baixo de suprimentos
async function checkLowSupplyStock(): Promise<boolean> {
  try {
    if (await hasRecentNotification('low_supply_stock', 6)) return false
    
    const db = await getDb()
    const supplies = db.supplies || []
    const lowStockSupplies = supplies.filter((supply: any) => 
      (supply.current_stock !== undefined ? supply.current_stock : supply.quantity || 0) <= (supply.min_stock || 10)
    )
    
    if (lowStockSupplies.length > 0) {
      const items = lowStockSupplies.map((item: any) => `${item.name} (${item.current_stock || item.quantity || 0} unidades)`).join(', ')
      
      await createNotificationForAllUsers(
        'low_supply_stock',
        'Estoque Baixo - Suprimentos',
        `Estoque baixo de suprimentos: ${items}`,
        'medium'
      )
      return true
    }
    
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
    const checks = [
      checkDamagedPrinters,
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
    'damaged_printer': checkDamagedPrinters,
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