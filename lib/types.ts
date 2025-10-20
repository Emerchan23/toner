export type SupplyType = "Toner" | "Tinta"

export interface Supply {
  id: string
  name: string
  type: SupplyType
  color: string
  quantity: number
  unit: string
  minimumStock: number
}

export interface PrinterSupply {
  supply_id: string
  supply_level: number
  level?: number
  supply_name?: string
  supply_type?: string
  supply_color?: string
  currentLevel?: number
  status?: string
}

export interface Printer {
  id: string
  model: string
  brand: string
  type: "Laser" | "Jato de Tinta" | "Matricial" | "Térmica" | "Tanque de Tinta"
  sector: string
  subsector: string
  // Compatibilidade com sistema antigo (impressoras laser com 1 suprimento)
  supplyId?: string
  currentLevel?: number
  // Novo sistema para múltiplos suprimentos (impressoras coloridas)
  supplies?: PrinterSupply[]
  status: "Ativa" | "Parada" | "Substituída" | "Em Manutenção"
  replacementReason?: string
  replacedById?: string
  replacementDate?: string
  tag?: string | string[]
  patrimonio?: string
  serial_number?: string
  location?: string
  notes?: string
}

export interface PrinterReplacement {
  id: string
  oldPrinterId: string
  newPrinterId: string
  date: string
  reason: string
  responsible: string
  observation?: string
  depositSectorId?: string
}

export interface MaintenanceRecord {
  id: string
  printer_id: string
  problem_date: string
  description: string
  status: "Pendente" | "Em andamento" | "Consertado"
  cost?: number
  company_name?: string
  created_at: string
  updated_at: string
  printer_tag?: string
}

export interface Sector {
  id: string
  name: string
  description?: string
  is_deposit?: boolean
  tags?: string | string[]
  subsectors: Subsector[]
}

export interface Subsector {
  id: string
  name: string
  responsible?: string
  tags?: string | string[]
  sectorId: string
}

export interface Dispatch {
  id: string
  date: string
  supplyType: SupplyType
  printerId: string
  sector: string
  subsector: string
  quantity: number
  responsible: string
  observation?: string
}

export interface HistoryEntry {
  id: string
  date: string
  type: "Entrada" | "Saída"
  supplyType: SupplyType
  item: string
  quantity: number
  sector?: string
  subsector?: string
  responsible: string
}

export interface ConsumptionReport {
  printerId: string
  printerModel: string
  printerBrand: string
  sector: string
  subsector: string
  supplyName: string
  supplyType: SupplyType
  totalConsumed: number
  unit: string
  averageMonthly: number
  lastDispatchDate: string
  dispatchCount: number
}
