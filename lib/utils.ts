import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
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
