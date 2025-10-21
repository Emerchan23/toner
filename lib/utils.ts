import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Configurações de fuso horário
const SAO_PAULO_TIMEZONE = 'America/Sao_Paulo'

/**
 * Obtém a data/hora atual no fuso horário de São Paulo
 */
export function getCurrentDateTimeSP(): Date {
  const now = new Date()
  
  // Obter o horário de São Paulo no formato correto
  const spTimeString = now.toLocaleString('sv-SE', { 
    timeZone: SAO_PAULO_TIMEZONE 
  })
  
  // Converter para Date tratando como horário local (não UTC)
  const spDate = new Date(spTimeString.replace(' ', 'T'))
  
  return spDate
}

/**
 * Formata uma data no padrão brasileiro (dd/mm/aaaa)
 */
export function formatDateBR(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return dateObj.toLocaleDateString('pt-BR', {
    timeZone: SAO_PAULO_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

/**
 * Formata uma data e hora no padrão brasileiro (dd/mm/aaaa hh:mm:ss)
 */
export function formatDateTimeBR(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return dateObj.toLocaleString('pt-BR', {
    timeZone: SAO_PAULO_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

/**
 * Converte uma data para o fuso horário de São Paulo e retorna em formato ISO
 */
export function toSaoPauloISO(date?: Date): string {
  const dateObj = date || getCurrentDateTimeSP()
  return new Date(dateObj.toLocaleString("en-US", { timeZone: SAO_PAULO_TIMEZONE })).toISOString()
}

/**
 * Obtém apenas a data (sem hora) no fuso horário de São Paulo no formato YYYY-MM-DD
 */
export function getCurrentDateSP(): string {
  const now = getCurrentDateTimeSP()
  return now.toISOString().split('T')[0]
}

/**
 * Converte timestamp para o fuso horário de São Paulo
 */
export function convertToSaoPauloTime(timestamp: string | Date): Date {
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp
  return new Date(date.toLocaleString("en-US", { timeZone: SAO_PAULO_TIMEZONE }))
}

/**
 * Obtém informações sobre o fuso horário atual
 */
export function getTimezoneInfo() {
  const now = new Date()
  const spTime = getCurrentDateTimeSP()
  
  return {
    timezone: SAO_PAULO_TIMEZONE,
    currentTime: spTime,
    formattedTime: formatDateTimeBR(spTime),
    offset: spTime.getTimezoneOffset(),
    utcTime: now.toISOString()
  }
}

export function calculateConsumption(dispatches: any[], printerId: string) {
  const printerDispatches = dispatches.filter((d) => d.printerId === printerId)
  const totalConsumed = printerDispatches.reduce((sum, d) => sum + d.quantity, 0)

  if (printerDispatches.length === 0) return { totalConsumed: 0, averageMonthly: 0, dispatchCount: 0 }

  const dates = printerDispatches.map((d) => new Date(d.date).getTime())
  const oldestDate = Math.min(...dates)
  const newestDate = Math.max(...dates)
  const monthsDiff = Math.max(1, (newestDate - oldestDate) / (1000 * 60 * 60 * 24 * 30))

  return {
    totalConsumed,
    averageMonthly: totalConsumed / monthsDiff,
    dispatchCount: printerDispatches.length,
  }
}

export function calculatePurchaseForecast(
  currentStock: number,
  minimumStock: number,
  averageMonthlyConsumption: number,
  forecastMonths = 3,
) {
  const projectedConsumption = averageMonthlyConsumption * forecastMonths
  const projectedStock = currentStock - projectedConsumption
  const needsToPurchase = projectedStock < minimumStock
  const quantityToPurchase = needsToPurchase ? Math.ceil(minimumStock - projectedStock + averageMonthlyConsumption) : 0

  return {
    projectedStock,
    needsToPurchase,
    quantityToPurchase,
    projectedConsumption,
  }
}
