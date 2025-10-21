"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { DateInputBR } from "@/components/ui/date-input-br"
import { CalendarIcon, Download, Filter, Search, TrendingUp, AlertTriangle, Package, Printer } from "lucide-react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts"
import { toast } from "sonner"
import { Pagination } from "@/components/pagination"

interface Supply {
  id: number
  model: string
  brand: string
  color: string
  quantity: number
  minimum_stock: number
  category: string
  estimated_days?: number
  status?: string
  // Novos campos para múltiplos toners
  color_category?: string
  consumption_pattern?: string
  priority_level?: string
  average_monthly_consumption?: number
  total_consumed_90_days?: number
}

interface MaintenanceRecord {
  id: number
  printer_id: number
  printer_name: string
  printer_tag?: string
  date: string
  description: string
  cost: number
  company: string
  status: string
}

interface ForecastData {
  model: string
  current_stock: number
  monthly_usage: number
  forecast_6_months: number
  forecast_12_months: number
  recommended_purchase: number
  // Novos campos para múltiplos toners
  color?: string
  supply_type?: string
  color_category?: string
  consumption_pattern?: string
  purchase_multiplier?: number
}

interface PrinterBySector {
  id: number
  name: string
  model: string
  tag: string | string[]
  sector: string
  subsector: string
  responsible: string
  estimated_consumption: number
  status: string
}

interface PrinterConsumption {
  printer_id: number
  printer_name: string
  printer_model: string
  printer_brand: string
  sector_id: number
  sector_name: string
  subsector_name?: string
  subsector_responsible?: string
  tags?: string
  total_consumption: number
  average_monthly_consumption: number
  supplies_consumed: Array<{
    name: string
    brand: string
    model: string
    type: string
    color?: string
    supply_color?: string
    supply_type?: string
    category?: string
    quantity: number
  }>
  movements_count: number
  // Novos campos para múltiplos toners
  consumption_by_category?: {
    'toner-preto'?: number
    'toner-colorido'?: number
    'tinta'?: number
  }
  primary_supply_type?: string
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316', '#06B6D4', '#84CC16', '#EC4899', '#6366F1', '#14B8A6', '#F59E0B']

export default function RelatoriosPage() {
  const [activeTab, setActiveTab] = useState("toners")
  const [loading, setLoading] = useState(false)
  
  // Estados para Relatório de Toners
  const [supplies, setSupplies] = useState<Supply[]>([])
  const [filteredSupplies, setFilteredSupplies] = useState<Supply[]>([])
  const [suppliesFilter, setSuppliesFilter] = useState("")
  const [suppliesCategory, setSuppliesCategory] = useState("all")
  const [showLowStock, setShowLowStock] = useState(false)

  // Estados para Histórico de Manutenção
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([])
  const [filteredMaintenance, setFilteredMaintenance] = useState<MaintenanceRecord[]>([])
  const [selectedPrinter, setSelectedPrinter] = useState("all")
  const [maintenanceDateFrom, setMaintenanceDateFrom] = useState<string>("")
  const [maintenanceDateTo, setMaintenanceDateTo] = useState<string>("")
  const [printers, setPrinters] = useState<{id: number, name: string}[]>([])

  // Estados para Previsão de Compra
  const [forecastData, setForecastData] = useState<ForecastData[]>([])
  const [forecastPeriod, setForecastPeriod] = useState("6")

  // Estados para Relatório por Setor
  const [printersBySector, setPrintersBySector] = useState<PrinterBySector[]>([])
  const [filteredPrintersBySector, setFilteredPrintersBySector] = useState<PrinterBySector[]>([])
  const [sectorFilter, setSectorFilter] = useState("all")
  const [sectors, setSectors] = useState<{id: number, name: string}[]>([])

  // Estados para Consumo de Toner por Impressora
  const [printerConsumption, setPrinterConsumption] = useState<{
    statistics: {
      total_printers: number
      printers_with_consumption: number
      total_consumption: number
      average_consumption: number
    }
    top_consumers: PrinterConsumption[]
    low_consumers: PrinterConsumption[]
    all_printers: PrinterConsumption[]
  } | null>(null)
  const [consumptionPeriod, setConsumptionPeriod] = useState("30")
  const [consumptionSector, setConsumptionSector] = useState("all")
  
  // Estados para paginação da seção Consumo por Toner
  const [currentPageConsumption, setCurrentPageConsumption] = useState(1)
  const [itemsPerPageConsumption, setItemsPerPageConsumption] = useState(15)

  // Carregar dados iniciais
  useEffect(() => {
    console.log('🚀 Iniciando carregamento dos dados da página de relatórios...')
    loadSupplies()
    loadPrinters()
    loadMaintenanceRecords()
    loadPrintersBySector()
    loadSectors()
  }, [])

  // Recarregar dados de previsão quando o período muda
  useEffect(() => {
    if (forecastPeriod) {
      console.log('🔄 Período de previsão mudou para:', forecastPeriod, 'meses')
      loadForecastData()
    }
  }, [forecastPeriod])

  // Recarregar dados de consumo quando período ou setor mudam
  useEffect(() => {
    if (activeTab === 'printer-consumption') {
      loadPrinterConsumption()
    }
  }, [consumptionPeriod, consumptionSector, activeTab])

  // Resetar paginação quando filtros mudam
  useEffect(() => {
    setCurrentPageConsumption(1)
  }, [consumptionPeriod, consumptionSector])

  // Filtrar suprimentos
  useEffect(() => {
    let filtered = supplies.filter(supply => 
      supply?.model?.toLowerCase().includes(suppliesFilter.toLowerCase()) ||
      supply?.brand?.toLowerCase().includes(suppliesFilter.toLowerCase())
    )

    if (suppliesCategory !== "all") {
      filtered = filtered.filter(supply => supply?.category === suppliesCategory)
    }

    if (showLowStock) {
      filtered = filtered.filter(supply => supply?.quantity <= supply?.minimum_stock)
    }

    setFilteredSupplies(filtered)
  }, [supplies, suppliesFilter, suppliesCategory, showLowStock])

  // Filtrar manutenções
  useEffect(() => {
    let filtered = maintenanceRecords

    if (selectedPrinter !== "all") {
      filtered = filtered.filter(record => record.printer_id.toString() === selectedPrinter)
    }

    if (maintenanceDateFrom) {
      filtered = filtered.filter(record => record.date >= maintenanceDateFrom)
    }

    if (maintenanceDateTo) {
      filtered = filtered.filter(record => record.date <= maintenanceDateTo)
    }

    setFilteredMaintenance(filtered)
  }, [maintenanceRecords, selectedPrinter, maintenanceDateFrom, maintenanceDateTo])

  // Filtrar impressoras por setor
  useEffect(() => {
    let filtered = printersBySector

    if (sectorFilter !== "all") {
      filtered = filtered.filter(printer => printer.sector === sectorFilter)
    }

    setFilteredPrintersBySector(filtered)
  }, [printersBySector, sectorFilter])

  const loadSupplies = async () => {
    try {
      console.log('🔄 Iniciando carregamento de suprimentos...')
      setLoading(true)
      const response = await fetch('/api/reports/toners', {
        credentials: 'include'
      })
      
      console.log('📡 Resposta da API toners:', response.status, response.statusText)
      
      if (response.ok) {
        const data = await response.json()
        console.log('📊 Dados recebidos da API toners:', data)
        
        // Mapear dados para incluir novos campos de múltiplos toners
        const mappedSupplies = (data.supplies || []).map((supply: any) => ({
          ...supply,
          color_category: supply.color_category || (supply.color === 'preto' ? 'toner-preto' : 'toner-colorido'),
          consumption_pattern: supply.consumption_pattern || 'normal',
          priority_level: supply.priority_level || 'normal',
          average_monthly_consumption: supply.average_monthly_consumption || 0,
          total_consumed_90_days: supply.total_consumed_90_days || 0
        }))
        
        setSupplies(mappedSupplies)
        console.log('✅ Suprimentos carregados:', mappedSupplies.length)
      } else {
        console.error('❌ Erro ao carregar suprimentos:', response.status, response.statusText)
        const errorText = await response.text()
        console.error('❌ Detalhes do erro:', errorText)
        setSupplies([])
      }
    } catch (error) {
      console.error('❌ Erro de rede ao carregar suprimentos:', error)
      setSupplies([])
    } finally {
      setLoading(false)
    }
  }

  const loadPrinters = async () => {
    try {
      console.log('🔄 Iniciando carregamento de impressoras...')
      const response = await fetch('/api/reports/printers', {
        credentials: 'include'
      })
      
      console.log('📡 Resposta da API printers:', response.status, response.statusText)
      
      if (response.ok) {
        const data = await response.json()
        console.log('📊 Dados recebidos da API printers:', data)
        setPrinters(data.printers || [])
        console.log('✅ Impressoras carregadas:', data.printers?.length || 0)
      } else {
        console.error('❌ Erro ao carregar impressoras:', response.status, response.statusText)
        const errorText = await response.text()
        console.error('❌ Detalhes do erro:', errorText)
      }
    } catch (error) {
      console.error('❌ Erro de rede ao carregar impressoras:', error)
    }
  }

  const loadMaintenanceRecords = async () => {
    try {
      console.log('🔍 Carregando maintenance...')
      const response = await fetch('/api/reports/maintenance', {
        credentials: 'include' // Incluir cookies de sessão
      })
      console.log('📡 Maintenance response status:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('🔧 Maintenance data:', data)
        
        // Verificar se data.maintenance existe e é um array
        if (data && Array.isArray(data.maintenance)) {
          console.log('✅ Maintenance records encontrados:', data.maintenance.length, 'itens')
          setMaintenanceRecords(data.maintenance)
        } else if (Array.isArray(data)) {
          console.log('✅ Maintenance records (array direto):', data.length, 'itens')
          setMaintenanceRecords(data)
        } else {
          console.warn('⚠️ Dados de maintenance não estão no formato esperado:', data)
          setMaintenanceRecords([])
        }
      } else {
        console.error('❌ Erro na resposta da API de manutenção:', response.status)
        setMaintenanceRecords([])
      }
    } catch (error) {
      console.error('💥 Erro ao carregar histórico de manutenção:', error)
      setMaintenanceRecords([])
    }
  }

  const loadForecastData = async () => {
    try {
      console.log('🔍 Carregando forecast com período:', forecastPeriod, 'meses')
      const response = await fetch(`/api/reports/forecast?periodo=${forecastPeriod}`, {
        credentials: 'include' // Incluir cookies de sessão
      })
      console.log('📡 Forecast response status:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('📊 Forecast data:', data)
        
        // Mapear dados da API para o formato esperado pelo frontend
        if (data && Array.isArray(data.forecasts)) {
          console.log('✅ Forecast data (object.forecasts):', data.forecasts.length, 'itens')
          
          const mappedData = data.forecasts.map((item: any) => ({
            model: item.supply?.name || 'N/A',
            current_stock: item.supply?.current_stock || 0,
            monthly_usage: item.consumption?.averageMonthlyConsumption || 0,
            forecast_6_months: Math.round((item.consumption?.averageMonthlyConsumption || 0) * 6),
            forecast_12_months: Math.round((item.consumption?.averageMonthlyConsumption || 0) * 12),
            recommended_purchase: item.forecast?.recommendedPurchase || 0,
            // Novos campos para múltiplos toners
            color: item.supply?.color || 'N/A',
            supply_type: item.supply?.type || 'toner',
            color_category: item.forecast?.colorCategory || 'toner-colorido',
            consumption_pattern: item.forecast?.consumptionPattern || 'normal',
            purchase_multiplier: item.forecast?.purchaseMultiplier || 1.0
          }))
          
          console.log('🔄 Mapped forecast data:', mappedData)
          setForecastData(mappedData)
        } else if (Array.isArray(data)) {
          console.log('✅ Forecast data (array):', data.length, 'itens')
          setForecastData(data)
        } else {
          console.warn('⚠️ Dados de previsão não estão no formato esperado:', data)
          setForecastData([])
        }
      } else {
        console.error('❌ Erro na resposta da API de previsão:', response.status)
        setForecastData([])
      }
    } catch (error) {
      console.error('💥 Erro ao carregar previsão:', error)
      setForecastData([])
    }
  }

  const loadPrintersBySector = async () => {
    try {
      console.log('🔍 Carregando dados de impressoras por setor...')
      const response = await fetch('/api/reports/printers-by-sector', {
        credentials: 'include' // Incluir cookies de sessão
      })
      console.log('📡 Printers by sector response status:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('📊 Printers by sector data:', data)
        
        // Mapear dados da API para o formato esperado pelo frontend
        if (data && Array.isArray(data.printers)) {
          console.log('✅ Printers data (object.printers):', data.printers.length, 'itens')
          
          const mappedData = data.printers.map((item: any) => ({
            id: item.id,
            name: item.modelo || 'N/A',
            model: item.modelo || 'N/A',
            tag: item.tag || 'N/A',
            sector: item.sector_info?.nome || 'N/A',
            subsector: item.sector_info?.subsector_nome || 'N/A',
            responsible: item.sector_info?.subsector_responsible || 'N/A',
            estimated_consumption: item.consumption?.total6Months || 0,
            status: item.status || 'N/A'
          }))
          
          console.log('🔄 Mapped printers data:', mappedData)
          setPrintersBySector(mappedData)
        } else if (Array.isArray(data)) {
          console.log('✅ Printers data (array):', data.length, 'itens')
          setPrintersBySector(data)
        } else {
          console.warn('⚠️ Dados de impressoras por setor não estão no formato esperado:', data)
          setPrintersBySector([])
        }
      } else {
        console.error('❌ Erro na resposta da API de impressoras por setor:', response.status)
        setPrintersBySector([])
      }
    } catch (error) {
      console.error('💥 Erro ao carregar impressoras por setor:', error)
      setPrintersBySector([])
    }
  }

  const loadSectors = async () => {
    try {
      const response = await fetch('/api/sectors', {
        credentials: 'include' // Incluir cookies de sessão
      })
      if (response.ok) {
        const data = await response.json()
        setSectors(Array.isArray(data) ? data : [])
      } else {
        console.error('Erro na resposta da API de setores:', response.status)
        setSectors([])
      }
    } catch (error) {
      console.error('Erro ao carregar setores:', error)
      setSectors([])
    }
  }

  const loadPrinterConsumption = async () => {
    try {
      console.log('🔍 Carregando dados de consumo de toner por impressora...')
      setLoading(true)
      
      const params = new URLSearchParams({
        period: consumptionPeriod,
        ...(consumptionSector !== 'all' && { sector_id: consumptionSector })
      })
      
      const response = await fetch(`/api/reports/printer-consumption?${params}`, {
        credentials: 'include'
      })
      
      console.log('📡 Printer consumption response status:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('📊 Printer consumption data:', data)
        setPrinterConsumption(data)
      } else {
        console.error('❌ Erro na resposta da API de consumo:', response.status)
        const errorText = await response.text()
        console.error('❌ Detalhes do erro:', errorText)
        setPrinterConsumption(null)
      }
    } catch (error) {
      console.error('💥 Erro ao carregar consumo de toner:', error)
      setPrinterConsumption(null)
    } finally {
      setLoading(false)
    }
  }

  const exportToPDF = async (reportType: string) => {
    setLoading(true)
    try {
      let reportData = getReportData(reportType)
      
      // Para o relatório por setor, buscar dados completos da API
      if (reportType === 'printers-by-sector') {
        try {
          const apiResponse = await fetch('/api/reports/printers-by-sector', {
            credentials: 'include'
          })
          
          if (apiResponse.ok) {
            const apiData = await apiResponse.json()
            reportData = apiData // Usar dados completos da API
          } else {
            console.warn('Erro ao buscar dados da API, usando dados locais')
          }
        } catch (apiError) {
          console.warn('Erro ao buscar dados da API, usando dados locais:', apiError)
        }
      }
      
      const response = await fetch(`/api/reports/export-pdf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Incluir cookies de sessão
        body: JSON.stringify({
          reportType,
          data: reportData,
          filters: getReportFilters(reportType)
        }),
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.style.display = 'none'
        a.href = url
        a.download = `relatorio-${reportType}-${format(new Date(), 'yyyy-MM-dd')}.pdf`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        toast.success('Relatório exportado com sucesso!')
      } else {
        const errorData = await response.json()
        console.error('Erro na resposta da API:', errorData)
        toast.error(`Erro ao exportar relatório: ${errorData.error || 'Erro desconhecido'}`)
      }
    } catch (error) {
      console.error('Erro ao exportar PDF:', error)
      toast.error('Erro ao exportar relatório')
    } finally {
      setLoading(false)
    }
  }

  const getReportData = (reportType: string) => {
    switch (reportType) {
      case 'toners':
        return filteredSupplies
      case 'maintenance':
        // Estrutura esperada pela função generateMaintenanceReportPDF
        const maintenanceStats = {
          total: filteredMaintenance.length,
          custoTotal: filteredMaintenance.reduce((sum, m) => sum + (m.cost || 0), 0),
          custoMedio: filteredMaintenance.length > 0 ? 
            filteredMaintenance.reduce((sum, m) => sum + (m.cost || 0), 0) / filteredMaintenance.length : 0,
          empresas: [...new Set(filteredMaintenance.map(m => m.company))].filter(Boolean).length,
          impressorasAtendidas: [...new Set(filteredMaintenance.map(m => m.printer_id))].length
        }
        return {
          maintenance: filteredMaintenance,
          stats: maintenanceStats,
          chartData: maintenanceCostData
        }
      case 'forecast':
        // Estrutura esperada pela função generateForecastReportPDF
        const forecastStats = {
          tonersAnalyzed: forecastData.length,
          totalConsumption: forecastData.reduce((sum, f) => sum + (f.monthly_usage || 0), 0),
          criticalToners: forecastData.filter(f => f.current_stock < f.monthly_usage).length,
          highPriorityToners: forecastData.filter(f => f.recommended_purchase > 0).length
        }
        
        // Mapear dados para o formato esperado pela função PDF
        const mappedForecasts = forecastData.map(item => ({
          toner: {
            modelo: item.model
          },
          consumption: {
            avgMonthly: item.monthly_usage
          },
          stock: {
            current: item.current_stock
          },
          forecast: {
            sixMonths: item.forecast_6_months,
            twelveMonths: item.forecast_12_months
          },
          recommendations: {
            buyFor6Months: item.recommended_purchase,
            urgency: item.current_stock < item.monthly_usage ? 'critica' : 
                    item.recommended_purchase > 0 ? 'alta' : 'normal'
          }
        }))
        
        return {
          forecasts: mappedForecasts,
          stats: forecastStats,
          period: forecastPeriod
        }
      case 'printers-by-sector':
        // Estrutura esperada pela função generatePrintersBySectorReportPDF
        // Precisamos buscar os dados completos da API
        return {
          printers: filteredPrintersBySector,
          sectorAnalysis: [], // Será preenchido pela API
          stats: {
            totalPrinters: filteredPrintersBySector.length,
            activePrinters: filteredPrintersBySector.filter(p => p.status === 'Ativa').length,
            inactivePrinters: filteredPrintersBySector.filter(p => p.status !== 'Ativa').length,
            totalSectors: [...new Set(filteredPrintersBySector.map(p => p.sector))].length,
            totalConsumption: filteredPrintersBySector.reduce((sum, p) => sum + (p.estimated_consumption || 0), 0),
            avgConsumptionPerPrinter: filteredPrintersBySector.length > 0 
              ? Math.round((filteredPrintersBySector.reduce((sum, p) => sum + (p.estimated_consumption || 0), 0) / filteredPrintersBySector.length) * 100) / 100
              : 0
          }
        }
      case 'printer-consumption':
        return printerConsumption?.all_printers || []
      default:
        return []
    }
  }

  const getReportFilters = (reportType: string) => {
    switch (reportType) {
      case 'toners':
        return { filter: suppliesFilter, category: suppliesCategory, showLowStock }
      case 'maintenance':
        return { printer: selectedPrinter, dateFrom: maintenanceDateFrom, dateTo: maintenanceDateTo }
      case 'forecast':
        return { period: forecastPeriod }
      case 'printers-by-sector':
        return { sector: sectorFilter }
      case 'printer-consumption':
        return { period: consumptionPeriod, sector: consumptionSector }
      default:
        return {}
    }
  }

  const getStockLevel = (current: number, minimum: number) => {
    const percentage = (current / minimum) * 100
    if (percentage <= 100) return { level: 'critical', color: 'bg-red-500' }
    if (percentage <= 150) return { level: 'low', color: 'bg-yellow-500' }
    return { level: 'good', color: 'bg-green-500' }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  // Dados para gráficos
  const suppliesChartData = filteredSupplies.map(supply => ({
    name: supply.model,
    estoque: supply.quantity,
    minimo: supply.minimum_stock,
    cor: supply.color,
    categoria: supply.color_category || supply.category
  }))

  const maintenanceCostData = filteredMaintenance.reduce((acc, record) => {
    // Validar se a data é válida antes de formatar
    if (!record.date) {
      console.warn('Data inválida encontrada:', record.date)
      return acc
    }
    
    const recordDate = new Date(record.date)
    if (isNaN(recordDate.getTime())) {
      console.warn('Data inválida encontrada:', record.date)
      return acc
    }
    
    const month = format(recordDate, 'MMM/yyyy', { locale: ptBR })
    const existing = acc.find(item => item.month === month)
    if (existing) {
      existing.cost += record.cost
    } else {
      acc.push({ month, cost: record.cost })
    }
    return acc
  }, [] as { month: string, cost: number }[])

  const forecastChartData = forecastData.map(item => ({
    model: item.model,
    atual: item.current_stock,
    previsao6m: item.forecast_6_months,
    previsao12m: item.forecast_12_months,
    cor: item.color,
    tipo: item.supply_type,
    categoria: item.color_category
  }))

  const sectorConsumptionData = filteredPrintersBySector.reduce((acc, printer) => {
    const existing = acc.find(item => item.sector === printer.sector)
    if (existing) {
      existing.consumption += printer.estimated_consumption
      existing.count += 1
    } else {
      acc.push({ 
        sector: printer.sector, 
        consumption: printer.estimated_consumption,
        count: 1
      })
    }
    return acc
  }, [] as { sector: string, consumption: number, count: number }[])

  // Debug logs para o gráfico
  console.log('🔍 DEBUG - Dados do gráfico por setor:')
  console.log('- Impressoras filtradas:', filteredPrintersBySector.length)
  console.log('- Dados do gráfico:', sectorConsumptionData)
  console.log('- Dados válidos para gráfico:', sectorConsumptionData.filter(item => item.consumption > 0 && item.sector !== 'N/A').length)
  
  // Debug detalhado dos dados
  console.log('🔍 DEBUG DETALHADO:')
  filteredPrintersBySector.forEach((printer, index) => {
    console.log(`Impressora ${index + 1}: ${printer.name} - Setor: ${printer.sector} - Consumo: ${printer.estimated_consumption}`)
  })
  
  console.log('🔍 DEBUG SETORES PROCESSADOS:')
  sectorConsumptionData.forEach((item, index) => {
    console.log(`Setor ${index + 1}: ${item.sector} - Consumo: ${item.consumption} - Impressoras: ${item.count}`)
  })
  
  // Verificar se há dados para exibir - CORRIGIR CONDIÇÃO
  const hasValidData = sectorConsumptionData.length > 0 && 
    sectorConsumptionData.some(item => item.sector !== 'N/A')
  
  if (!hasValidData) {
    console.warn('⚠️ AVISO: Nenhum dado válido encontrado para o gráfico de setores')
  } else {
    console.log('✅ Dados válidos encontrados para o gráfico:', sectorConsumptionData.length, 'setores')
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Relatórios</h1>
          <p className="text-muted-foreground">
            Análises detalhadas de estoque, manutenção e previsões
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="toners" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Relatório de Toners
          </TabsTrigger>
          <TabsTrigger value="maintenance" className="flex items-center gap-2">
            <Printer className="h-4 w-4" />
            Histórico de Manutenção
          </TabsTrigger>
          <TabsTrigger value="forecast" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Previsão de Compra
          </TabsTrigger>
          <TabsTrigger value="printers-by-sector" className="flex items-center gap-2">
            <Printer className="h-4 w-4" />
            Por Setor/Subsetor
          </TabsTrigger>
          <TabsTrigger value="printer-consumption" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Consumo de Toner
          </TabsTrigger>
        </TabsList>

        {/* Relatório de Toners */}
        <TabsContent value="toners" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Relatório de Toners</CardTitle>
                <CardDescription>
                  Inventário completo com alertas de estoque baixo
                </CardDescription>
              </div>
              <Button 
                onClick={() => exportToPDF('toners')} 
                disabled={loading}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Exportar PDF
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Filtros */}
              <div className="flex flex-wrap gap-4">
                <div className="flex-1 min-w-[200px]">
                  <Input
                    placeholder="Buscar por modelo ou marca..."
                    value={suppliesFilter}
                    onChange={(e) => setSuppliesFilter(e.target.value)}
                    className="w-full"
                  />
                </div>
                <Select value={suppliesCategory} onValueChange={setSuppliesCategory}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as categorias</SelectItem>
                    <SelectItem value="toner">Toner</SelectItem>
                    <SelectItem value="cartucho">Cartucho</SelectItem>
                    <SelectItem value="cilindro">Cilindro</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant={showLowStock ? "default" : "outline"}
                  onClick={() => setShowLowStock(!showLowStock)}
                  className="flex items-center gap-2"
                >
                  <AlertTriangle className="h-4 w-4" />
                  Apenas Estoque Baixo
                </Button>
              </div>

              {/* Gráfico de Estoque */}
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={suppliesChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="estoque" fill="#3B82F6" name="Estoque Atual" />
                    <Bar dataKey="minimo" fill="#EF4444" name="Estoque Mínimo" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Tabela de Suprimentos */}
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Modelo</TableHead>
                      <TableHead>Marca</TableHead>
                      <TableHead>Cor</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Estoque</TableHead>
                      <TableHead>Mínimo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Dias Restantes</TableHead>
                      <TableHead>Consumo Médio/Mês</TableHead>
                      <TableHead>Padrão de Uso</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-8">
                          <div className="flex items-center justify-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900"></div>
                            Carregando suprimentos...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredSupplies.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-8 text-gray-500">
                          {supplies.length === 0 ? 'Nenhum suprimento encontrado no banco de dados' : 'Nenhum suprimento corresponde aos filtros aplicados'}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredSupplies.map((supply, index) => {
                        const stockLevel = getStockLevel(supply.quantity, supply.minimum_stock)
                        return (
                          <TableRow key={`${supply.id}-${index}`}>
                            <TableCell className="font-medium">{supply.model}</TableCell>
                            <TableCell>{supply.brand}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={
                                supply.color === 'preto' ? 'bg-gray-100 text-gray-800' :
                                supply.color === 'ciano' ? 'bg-cyan-100 text-cyan-800' :
                                supply.color === 'magenta' ? 'bg-pink-100 text-pink-800' :
                                supply.color === 'amarelo' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-blue-100 text-blue-800'
                              }>
                                {supply.color}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {supply.color_category || supply.category}
                              </Badge>
                            </TableCell>
                            <TableCell>{supply.quantity}</TableCell>
                            <TableCell>{supply.minimum_stock}</TableCell>
                            <TableCell>
                              <Badge 
                                variant={stockLevel.level === 'critical' ? 'destructive' : 
                                       stockLevel.level === 'low' ? 'secondary' : 'default'}
                              >
                                {stockLevel.level === 'critical' ? 'Crítico' :
                                 stockLevel.level === 'low' ? 'Baixo' : 'Normal'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {supply.estimated_days && supply.estimated_days > 0 ? `${supply.estimated_days} dias` : 'N/A'}
                            </TableCell>
                            <TableCell>
                              {supply.average_monthly_consumption ? `${supply.average_monthly_consumption.toFixed(1)}` : 'N/A'}
                            </TableCell>
                            <TableCell>
                              <Badge variant={
                                supply.consumption_pattern === 'alto' ? 'destructive' :
                                supply.consumption_pattern === 'medio' ? 'secondary' : 'default'
                              }>
                                {supply.consumption_pattern || 'normal'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Histórico de Manutenção */}
        <TabsContent value="maintenance" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Histórico de Manutenção</CardTitle>
                <CardDescription>
                  Timeline detalhada por impressora com análise de custos
                </CardDescription>
              </div>
              <Button 
                onClick={() => exportToPDF('maintenance')} 
                disabled={loading}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Exportar PDF
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Filtros */}
              <div className="flex flex-wrap gap-4">
                <Select value={selectedPrinter} onValueChange={setSelectedPrinter}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Selecionar impressora" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as impressoras</SelectItem>
                    {printers.map((printer) => (
                      <SelectItem key={printer.id} value={printer.id.toString()}>
                        {printer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Data inicial</label>
                  <DateInputBR
                    value={maintenanceDateFrom}
                    onChange={setMaintenanceDateFrom}
                    className="w-40"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Data final</label>
                  <DateInputBR
                    value={maintenanceDateTo}
                    onChange={setMaintenanceDateTo}
                    className="w-40"
                  />
                </div>
              </div>

              {/* Gráfico de Custos por Mês */}
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={maintenanceCostData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Line type="monotone" dataKey="cost" stroke="#3B82F6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Tabela de Manutenções */}
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Impressora</TableHead>
                      <TableHead>Tag</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Empresa</TableHead>
                      <TableHead>Custo</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMaintenance.map((record, index) => (
                      <TableRow key={`${record.id}-${index}`}>
                        <TableCell>
                          {(() => {
                            const recordDate = new Date(record.date)
                            return isNaN(recordDate.getTime()) 
                              ? 'Data inválida' 
                              : format(recordDate, 'dd/MM/yyyy', { locale: ptBR })
                          })()}
                        </TableCell>
                        <TableCell className="font-medium">{record.printer_name}</TableCell>
                        <TableCell>{record.printer_tag || 'N/A'}</TableCell>
                        <TableCell>{record.description}</TableCell>
                        <TableCell>{record.company}</TableCell>
                        <TableCell>{formatCurrency(record.cost)}</TableCell>
                        <TableCell>
                          <Badge 
                            variant={record.status === 'Consertado' ? 'default' : 
                                   record.status === 'Pendente' ? 'secondary' : 
                                   record.status === 'Em andamento' ? 'outline' : 'destructive'}
                          >
                            {record.status === 'Consertado' ? 'Concluída' :
                             record.status === 'Pendente' ? 'Pendente' :
                             record.status === 'Em andamento' ? 'Em Andamento' : 'Cancelada'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Previsão de Compra */}
        <TabsContent value="forecast" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Previsão de Compra de Toner</CardTitle>
                <CardDescription>
                  Análise preditiva baseada no histórico de consumo
                </CardDescription>
              </div>
              <Button 
                onClick={() => exportToPDF('forecast')} 
                disabled={loading}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Exportar PDF
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Filtro de Período */}
              <div className="flex gap-4">
                <Select value={forecastPeriod} onValueChange={setForecastPeriod}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Período de previsão" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="6">6 meses</SelectItem>
                    <SelectItem value="12">12 meses</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Gráfico de Previsão */}
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={forecastChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="model" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="atual" fill="#10B981" name="Estoque Atual" />
                    <Bar dataKey="previsao6m" fill="#3B82F6" name="Previsão 6 meses" />
                    <Bar dataKey="previsao12m" fill="#F59E0B" name="Previsão 12 meses" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Tabela de Previsões */}
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Modelo</TableHead>
                      <TableHead>Cor</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Estoque Atual</TableHead>
                      <TableHead>Uso Mensal</TableHead>
                      <TableHead>Previsão 6m</TableHead>
                      <TableHead>Previsão 12m</TableHead>
                      <TableHead>Compra Recomendada</TableHead>
                      <TableHead>Padrão de Consumo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {forecastData.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.model}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={
                            item.color === 'preto' ? 'bg-gray-100 text-gray-800' :
                            item.color === 'ciano' ? 'bg-cyan-100 text-cyan-800' :
                            item.color === 'magenta' ? 'bg-pink-100 text-pink-800' :
                            item.color === 'amarelo' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }>
                            {item.color || 'N/A'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {item.supply_type || 'toner'}
                          </Badge>
                        </TableCell>
                        <TableCell>{item.current_stock}</TableCell>
                        <TableCell>{item.monthly_usage}</TableCell>
                        <TableCell>{item.forecast_6_months}</TableCell>
                        <TableCell>{item.forecast_12_months}</TableCell>
                        <TableCell>
                          <Badge variant={item.recommended_purchase > 0 ? "destructive" : "default"}>
                            {item.recommended_purchase > 0 ? `${item.recommended_purchase} unidades` : 'Não necessário'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={
                            item.consumption_pattern === 'alto' ? 'destructive' :
                            item.consumption_pattern === 'medio' ? 'secondary' : 'default'
                          }>
                            {item.consumption_pattern || 'normal'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Relatório por Setor/Subsetor */}
        <TabsContent value="printers-by-sector" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Relatório por Setor/Subsetor</CardTitle>
                <CardDescription>
                  Distribuição de impressoras e consumo estimado por setor
                </CardDescription>
              </div>
              <Button 
                onClick={() => exportToPDF('printers-by-sector')} 
                disabled={loading}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Exportar PDF
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Filtros */}
              <div className="flex gap-4">
                <Select value={sectorFilter} onValueChange={setSectorFilter}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Filtrar por setor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os setores</SelectItem>
                    {sectors.map((sector) => (
                      <SelectItem key={sector.id} value={sector.name}>
                        {sector.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Gráfico de Consumo por Setor */}
              <div className="h-[300px]">
                {sectorConsumptionData.length > 0 && sectorConsumptionData.some(item => item.sector !== 'N/A') ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={sectorConsumptionData.filter(item => item.sector !== 'N/A')} 
                      margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="sector" 
                        tick={{ fontSize: 10 }}
                        interval={0}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip 
                        formatter={(value, name) => [value, name]}
                        labelFormatter={(label) => `Setor: ${label}`}
                      />
                      <Bar 
                        dataKey="consumption" 
                        fill="#3B82F6" 
                        name="Consumo Estimado (6 meses)"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    <div className="text-center">
                      <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Nenhum dado disponível para exibir</p>
                      <p className="text-sm">Verifique se há impressoras cadastradas com setores definidos</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Tabela de Impressoras por Setor */}
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Modelo</TableHead>
                      <TableHead>Tag</TableHead>
                      <TableHead>Setor</TableHead>
                      <TableHead>Subsetor</TableHead>
                      <TableHead>Responsável</TableHead>
                      <TableHead>Consumo Estimado</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPrintersBySector.map((printer) => (
                      <TableRow key={printer.id}>
                        <TableCell className="font-medium">{printer.name}</TableCell>
                        <TableCell>{printer.model}</TableCell>
                        <TableCell>
                          {Array.isArray(printer.tag) 
                            ? printer.tag.join(', ') 
                            : printer.tag}
                        </TableCell>
                        <TableCell>{printer.sector}</TableCell>
                        <TableCell>{printer.subsector}</TableCell>
                        <TableCell>{printer.responsible}</TableCell>
                        <TableCell>{printer.estimated_consumption} páginas/mês</TableCell>
                        <TableCell>
                          <Badge 
                            variant={printer.status === 'Ativa' ? 'default' : 'secondary'}
                          >
                            {printer.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Consumo de Toner por Impressora */}
        <TabsContent value="printer-consumption" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Consumo de Toner por Impressora</CardTitle>
                <CardDescription>
                  Análise de consumo de toner por impressora com rankings e estatísticas
                </CardDescription>
              </div>
              <Button 
                onClick={() => exportToPDF('printer-consumption')} 
                disabled={loading}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Exportar PDF
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Filtros */}
              <div className="flex flex-wrap gap-4">
                <Select value={consumptionPeriod} onValueChange={setConsumptionPeriod}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">Últimos 30 dias</SelectItem>
                    <SelectItem value="60">Últimos 60 dias</SelectItem>
                    <SelectItem value="90">Últimos 90 dias</SelectItem>
                    <SelectItem value="180">Últimos 6 meses</SelectItem>
                    <SelectItem value="365">Último ano</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={consumptionSector} onValueChange={setConsumptionSector}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Setor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os setores</SelectItem>
                    {sectors.map(sector => (
                      <SelectItem key={sector.id} value={sector.id.toString()}>
                        {sector.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                    <p className="text-muted-foreground">Carregando dados de consumo...</p>
                  </div>
                </div>
              ) : printerConsumption ? (
                <>
                  {/* Cards de Estatísticas */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold text-blue-600">
                          {printerConsumption.statistics.total_printers}
                        </div>
                        <p className="text-sm text-muted-foreground">Total de Impressoras</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold text-green-600">
                          {printerConsumption.statistics.printers_with_consumption}
                        </div>
                        <p className="text-sm text-muted-foreground">Com Consumo</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold text-orange-600">
                          {printerConsumption.statistics.total_consumption}
                        </div>
                        <p className="text-sm text-muted-foreground">Consumo Total</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold text-purple-600">
                          {printerConsumption.statistics.average_consumption.toFixed(1)}
                        </div>
                        <p className="text-sm text-muted-foreground">Consumo Médio</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Cards de Maior e Menor Consumo */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Maior Consumo */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg text-red-600">🏆 Maior Consumo</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {printerConsumption.top_consumers.length > 0 ? (
                          <div className="space-y-3">
                            {printerConsumption.top_consumers.slice(0, 5).map((printer, index) => (
                              <div key={printer.printer_id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                                <div>
                                  <div className="font-medium">{index + 1}. {printer.printer_name}</div>
                                  <div className="text-sm text-muted-foreground">
                                    {printer.printer_model} - {printer.sector_name}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-bold text-red-600">{printer.total_consumption}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {printer.average_monthly_consumption.toFixed(1)}/mês
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-muted-foreground">Nenhum dado de consumo encontrado</p>
                        )}
                      </CardContent>
                    </Card>

                    {/* Menor Consumo */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg text-green-600">🌱 Menor Consumo</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {printerConsumption.low_consumers.length > 0 ? (
                          <div className="space-y-3">
                            {printerConsumption.low_consumers.slice(0, 5).map((printer, index) => (
                              <div key={printer.printer_id} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                                <div>
                                  <div className="font-medium">{index + 1}. {printer.printer_name}</div>
                                  <div className="text-sm text-muted-foreground">
                                    {printer.printer_model} - {printer.sector_name}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-bold text-green-600">{printer.total_consumption}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {printer.average_monthly_consumption.toFixed(1)}/mês
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-muted-foreground">Nenhum dado de consumo encontrado</p>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Gráfico de Barras */}
                  {printerConsumption.all_printers.filter(p => p.total_consumption > 0).length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Consumo por Impressora</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-[400px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart 
                              data={printerConsumption.all_printers
                                .filter(p => p.total_consumption > 0)
                                .slice(0, 15)
                                .map(p => ({
                                  name: p.printer_name,
                                  consumo: p.total_consumption,
                                  media_mensal: p.average_monthly_consumption
                                }))}
                              layout="horizontal"
                              margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis type="number" />
                              <YAxis dataKey="name" type="category" width={100} />
                              <Tooltip 
                                formatter={(value, name) => [
                                  name === 'consumo' ? `${value} unidades` : `${Number(value).toFixed(1)} unidades/mês`,
                                  name === 'consumo' ? 'Consumo Total' : 'Média Mensal'
                                ]}
                              />
                              <Bar dataKey="consumo" fill="#3B82F6" name="Consumo Total" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Tabela Detalhada */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Detalhamento por Impressora</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Impressora</TableHead>
                              <TableHead>Modelo</TableHead>
                              <TableHead>Tag</TableHead>
                              <TableHead>Setor</TableHead>
                              <TableHead>Subsetor</TableHead>
                              <TableHead>Responsável</TableHead>
                              <TableHead>Tipo Principal</TableHead>
                              <TableHead>Consumo por Categoria</TableHead>
                              <TableHead className="text-right">Consumo Total</TableHead>
                              <TableHead className="text-right">Média Mensal</TableHead>
                              <TableHead className="text-right">Movimentações</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {(() => {
                              // Calcular paginação
                              const totalPages = Math.ceil(printerConsumption.all_printers.length / itemsPerPageConsumption)
                              const startIndex = (currentPageConsumption - 1) * itemsPerPageConsumption
                              const paginatedPrinters = printerConsumption.all_printers.slice(startIndex, startIndex + itemsPerPageConsumption)
                              
                              return paginatedPrinters.map((printer) => (
                                <TableRow key={printer.printer_id}>
                                  <TableCell className="font-medium">
                                    {printer.printer_name}
                                  </TableCell>
                                  <TableCell>{printer.printer_model}</TableCell>
                                  <TableCell>{printer.tags || 'N/A'}</TableCell>
                                  <TableCell>{printer.sector_name}</TableCell>
                                  <TableCell>{printer.subsector_name || 'N/A'}</TableCell>
                                  <TableCell>{printer.subsector_responsible || 'N/A'}</TableCell>
                                  <TableCell>
                                    <Badge variant="secondary">
                                      {printer.primary_supply_type || 'toner'}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>
                                    <div className="space-y-1">
                                      {printer.consumption_by_category && Object.entries(printer.consumption_by_category).map(([category, data], idx) => (
                                        <div key={idx} className="text-xs">
                                          <Badge variant="outline" className="mr-1">
                                            {category}: {data.quantity}
                                          </Badge>
                                        </div>
                                      ))}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {printer.total_consumption}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {printer.average_monthly_consumption.toFixed(1)}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {printer.movements_count}
                                  </TableCell>
                                </TableRow>
                              ))
                            })()}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Paginação */}
                      {printerConsumption.all_printers.length > 0 && (
                        <Pagination
                          currentPage={currentPageConsumption}
                          totalPages={Math.ceil(printerConsumption.all_printers.length / itemsPerPageConsumption)}
                          itemsPerPage={itemsPerPageConsumption}
                          totalItems={printerConsumption.all_printers.length}
                          onPageChange={setCurrentPageConsumption}
                          onItemsPerPageChange={(newItemsPerPage) => {
                            setItemsPerPageConsumption(newItemsPerPage)
                            setCurrentPageConsumption(1)
                          }}
                        />
                      )}
                    </CardContent>
                  </Card>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Nenhum dado de consumo encontrado para o período selecionado.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}