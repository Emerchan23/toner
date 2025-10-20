import jsPDF from 'jspdf'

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

interface PrinterData {
  id: number
  name: string
  model: string
  status: string
  tag?: string | string[]
  patrimonio?: string
  brand?: string
}

interface SupplyMovement {
  movement_date: string
  supply_name: string
  supply_type: string
  quantity: number
  unit_price: number
  calculated_cost: number
}

interface MaintenanceRecord {
  maintenance_date: string
  service_type: string
  description: string
  cost: number
  status: string
}

interface ReportData {
  printer?: PrinterData
  period: {
    start_date: string
    end_date: string
  }
  supplyCosts: {
    movements: SupplyMovement[]
    total_cost: number
    total_movements: number
  }
  maintenanceCosts: {
    maintenance_records: MaintenanceRecord[]
    total_cost: number
    total_services: number
  }
}

// Interfaces para novos tipos de relatório
interface ForecastItem {
  supply_name: string
  supply_type: string
  average_monthly_consumption: number
  current_stock: number
  projected_need: number
  recommended_purchase: number
}

interface StockItem {
  supply_name: string
  supply_type: string
  brand: string
  model: string
  color: string
  current_quantity: number
  minimum_quantity: number
  maximum_quantity: number
  status: string
  last_updated: string
}

interface PrinterByModelItem {
  model: string
  brand: string
  active_printers: number
  inactive_printers: number
  total_printers: number
  percentage: number
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value)
}

const formatDate = (date: string | Date) => {
  return new Date(date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
}

// Função para buscar dados da empresa
const getCompanyData = async (): Promise<Company | null> => {
  try {
    // Importar diretamente do banco de dados em vez de fazer fetch
    const { db } = await import('@/lib/db')
    const result = await db.get('SELECT * FROM company LIMIT 1')
    return result || null
  } catch (error) {
    console.error('Erro ao buscar dados da empresa:', error)
  }
  return null
}

const addHeader = async (doc: jsPDF, title: string) => {
  // Buscar dados da empresa
  const company = await getCompanyData()
  
  let yPos = 20
  
  // Nome da empresa ou SupraToner como fallback
  doc.setFontSize(20)
  const companyName = company?.name || 'SupraToner'
  doc.text(companyName, 20, yPos)
  yPos += 10
  
  // Informações da empresa se disponíveis
  if (company) {
    doc.setFontSize(10)
    
    // CNPJ
    if (company.cnpj) {
      doc.text(`CNPJ: ${company.cnpj}`, 20, yPos)
      yPos += 8
    }
    
    // Endereço completo
    if (company.address || company.city || company.state) {
      let addressLine = ''
      if (company.address) addressLine += company.address
      if (company.city) addressLine += (addressLine ? ', ' : '') + company.city
      if (company.state) addressLine += (addressLine ? ' - ' : '') + company.state
      if (company.zip_code) addressLine += (addressLine ? ' - ' : '') + company.zip_code
      
      if (addressLine) {
        doc.text(addressLine, 20, yPos)
        yPos += 8
      }
    }
    
    // Telefone e Email na mesma linha se ambos existirem
    let contactLine = ''
    if (company.phone) contactLine += `Tel: ${company.phone}`
    if (company.email) contactLine += (contactLine ? ' | ' : '') + `Email: ${company.email}`
    
    if (contactLine) {
      doc.text(contactLine, 20, yPos)
      yPos += 8
    }
    
    yPos += 5 // Espaço extra após dados da empresa
  }
  
  // Título do relatório
  doc.setFontSize(16)
  doc.text(title, 20, yPos)
  yPos += 15
  
  // Data e hora de geração
  doc.setFontSize(10)
  const now = new Date()
  doc.text(`Gerado em: ${formatDate(now)} às ${now.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`, 20, yPos)
  yPos += 10
  
  // Linha separadora
  doc.line(20, yPos, 190, yPos)
  
  return yPos + 10
}

const addFooter = async (doc: jsPDF) => {
  const company = await getCompanyData()
  const companyName = company?.name || 'SupraToner'
  
  const pageCount = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.text(`Página ${i} de ${pageCount}`, 170, 285)
    doc.text(`${companyName} - Sistema de Gestão de Suprimentos`, 20, 285)
  }
}

// Função original mantida para compatibilidade
export function exportReportToPDF(title: string, data: ReportData, type: string = 'custom') {
  const doc = new jsPDF()
  
  // Header
  doc.setFontSize(20)
  doc.text('SupraToner', 20, 20)
  doc.setFontSize(16)
  doc.text(title, 20, 35)
  doc.setFontSize(12)
  
  if (data.printer) {
    // Informações básicas da impressora
    doc.text(`Impressora: ${data.printer.name || data.printer.model}`, 20, 45)
    
    let yPos = 55
    
    // Adicionar informações de tag e patrimônio
    if (data.printer.tag) {
      const tagText = Array.isArray(data.printer.tag) 
        ? `Tags: ${data.printer.tag.join(', ')}` 
        : `Tag: ${data.printer.tag}`
      doc.text(tagText, 20, yPos)
      yPos += 10
    }
    
    if (data.printer.patrimonio) {
      doc.text(`Patrimônio: ${data.printer.patrimonio}`, 20, yPos)
      yPos += 10
    }
    
    if (data.printer.brand) {
      doc.text(`Marca: ${data.printer.brand}`, 20, yPos)
      yPos += 10
    }
    
    doc.text(`Status: ${data.printer.status}`, 20, yPos)
    yPos += 10
    
    doc.text(`Período: ${new Date(data.period.start_date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })} até ${new Date(data.period.end_date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`, 20, yPos)
    yPos += 10
    const now = new Date()
    doc.text(`Gerado em: ${now.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })} às ${now.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`, 20, yPos)
    
    // Line separator
    doc.line(20, yPos + 10, 190, yPos + 10)
    
    let yPosition = yPos + 25
    
    // Gastos com Suprimentos
    doc.setFontSize(14)
    doc.text('GASTOS COM SUPRIMENTOS', 20, yPosition)
    yPosition += 15
    
    doc.setFontSize(12)
    doc.text(`Total Gasto: ${formatCurrency(data.supplyCosts.total_cost)}`, 20, yPosition)
    yPosition += 10
    doc.text(`Total de Movimentações: ${data.supplyCosts.total_movements}`, 20, yPosition)
    yPosition += 10
    doc.text(`Média por Movimentação: ${formatCurrency(data.supplyCosts.total_movements > 0 ? data.supplyCosts.total_cost / data.supplyCosts.total_movements : 0)}`, 20, yPosition)
    yPosition += 20
    
    if (data.supplyCosts.movements.length > 0) {
      doc.text('Detalhamento das Movimentações:', 20, yPosition)
      yPosition += 10
      
      // Table headers
      doc.setFontSize(10)
      doc.text('Data', 20, yPosition)
      doc.text('Item', 50, yPosition)
      doc.text('Tipo', 100, yPosition)
      doc.text('Qtd', 130, yPosition)
      doc.text('Valor Unit.', 150, yPosition)
      doc.text('Valor Total', 180, yPosition)
      yPosition += 5
      doc.line(20, yPosition, 200, yPosition)
      yPosition += 10
      
      data.supplyCosts.movements.slice(0, 10).forEach((movement) => {
        if (yPosition > 250) {
          doc.addPage()
          yPosition = 20
        }
        
        doc.text(new Date(movement.movement_date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }), 20, yPosition)
        doc.text(movement.supply_name.substring(0, 15), 50, yPosition)
        doc.text(movement.supply_type, 100, yPosition)
        doc.text(movement.quantity.toString(), 130, yPosition)
        doc.text(formatCurrency(movement.unit_price), 150, yPosition)
        doc.text(formatCurrency(movement.calculated_cost), 180, yPosition)
        yPosition += 8
      })
      
      if (data.supplyCosts.movements.length > 10) {
        yPosition += 5
        doc.text(`... e mais ${data.supplyCosts.movements.length - 10} movimentações`, 20, yPosition)
      }
    }
    
    yPosition += 20
    
    // Gastos com Manutenção
    if (yPosition > 200) {
      doc.addPage()
      yPosition = 20
    }
    
    doc.setFontSize(14)
    doc.text('GASTOS COM MANUTENÇÃO', 20, yPosition)
    yPosition += 15
    
    doc.setFontSize(12)
    doc.text(`Total Gasto: ${formatCurrency(data.maintenanceCosts.total_cost)}`, 20, yPosition)
    yPosition += 10
    doc.text(`Total de Serviços: ${data.maintenanceCosts.total_services}`, 20, yPosition)
    yPosition += 10
    doc.text(`Média por Serviço: ${formatCurrency(data.maintenanceCosts.total_services > 0 ? data.maintenanceCosts.total_cost / data.maintenanceCosts.total_services : 0)}`, 20, yPosition)
    yPosition += 20
    
    if (data.maintenanceCosts.maintenance_records.length > 0) {
      doc.text('Detalhamento das Manutenções:', 20, yPosition)
      yPosition += 10
      
      // Table headers
      doc.setFontSize(10)
      doc.text('Data', 20, yPosition)
      doc.text('Tipo de Serviço', 50, yPosition)
      doc.text('Status', 120, yPosition)
      doc.text('Custo', 160, yPosition)
      yPosition += 5
      doc.line(20, yPosition, 190, yPosition)
      yPosition += 10
      
      data.maintenanceCosts.maintenance_records.slice(0, 10).forEach((record) => {
        if (yPosition > 250) {
          doc.addPage()
          yPosition = 20
        }
        
        doc.text(new Date(record.maintenance_date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }), 20, yPosition)
        doc.text(record.service_type.substring(0, 20), 50, yPosition)
        doc.text(record.status, 120, yPosition)
        doc.text(formatCurrency(record.cost), 160, yPosition)
        yPosition += 8
      })
      
      if (data.maintenanceCosts.maintenance_records.length > 10) {
        yPosition += 5
        doc.text(`... e mais ${data.maintenanceCosts.maintenance_records.length - 10} registros`, 20, yPosition)
      }
    }
    
    // Summary
    if (yPosition > 220) {
      doc.addPage()
      yPosition = 20
    }
    
    yPosition += 20
    doc.setFontSize(14)
    doc.text('RESUMO GERAL', 20, yPosition)
    yPosition += 15
    
    doc.setFontSize(12)
    const totalGeral = data.supplyCosts.total_cost + data.maintenanceCosts.total_cost
    doc.text(`Gasto Total com Suprimentos: ${formatCurrency(data.supplyCosts.total_cost)}`, 20, yPosition)
    yPosition += 10
    doc.text(`Gasto Total com Manutenção: ${formatCurrency(data.maintenanceCosts.total_cost)}`, 20, yPosition)
    yPosition += 10
    doc.line(20, yPosition, 120, yPosition)
    yPosition += 10
    doc.setFontSize(14)
    doc.text(`TOTAL GERAL: ${formatCurrency(totalGeral)}`, 20, yPosition)
  }
  
  // Footer
  doc.setFontSize(10)
  const pageCount = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.text(`Página ${i} de ${pageCount}`, 170, 285)
  }
  
  // Save the PDF
  const fileName = `relatorio-${data.printer?.name || 'impressora'}-${new Date().toISOString().split('T')[0]}.pdf`
  doc.save(fileName)
}

// Nova função para Previsão de Compra
export async function exportForecastToPDF(forecastData: ForecastItem[], analysisPeriod: string, projectionPeriod: string) {
  const doc = new jsPDF()
  let yPos = await addHeader(doc, 'Previsão de Compra de Suprimentos')
  
  // Informações do relatório
  doc.setFontSize(12)
  doc.text(`Período de Análise: ${analysisPeriod} meses`, 20, yPos)
  yPos += 10
  doc.text(`Projeção para: ${projectionPeriod} meses`, 20, yPos)
  yPos += 20
  
  // Resumo
  const totalRecommended = forecastData.reduce((sum, item) => sum + item.recommended_purchase, 0)
  const itemsNeedingPurchase = forecastData.filter(item => item.recommended_purchase > 0).length
  
  doc.setFontSize(14)
  doc.text('RESUMO DA PREVISÃO', 20, yPos)
  yPos += 15
  
  doc.setFontSize(12)
  doc.text(`Total de itens analisados: ${forecastData.length}`, 20, yPos)
  yPos += 10
  doc.text(`Itens que precisam de compra: ${itemsNeedingPurchase}`, 20, yPos)
  yPos += 10
  doc.text(`Total de unidades recomendadas: ${totalRecommended}`, 20, yPos)
  yPos += 20
  
  // Tabela de previsão
  doc.setFontSize(14)
  doc.text('DETALHAMENTO DA PREVISÃO', 20, yPos)
  yPos += 15
  
  // Cabeçalhos da tabela
  doc.setFontSize(10)
  doc.text('Suprimento', 20, yPos)
  doc.text('Tipo', 70, yPos)
  doc.text('Consumo/Mês', 100, yPos)
  doc.text('Estoque', 130, yPos)
  doc.text('Necessário', 155, yPos)
  doc.text('Comprar', 180, yPos)
  yPos += 5
  doc.line(20, yPos, 200, yPos)
  yPos += 10
  
  forecastData.forEach((item) => {
    if (yPos > 250) {
      doc.addPage()
      yPos = 20
    }
    
    doc.text(item.supply_name.substring(0, 20), 20, yPos)
    doc.text(item.supply_type, 70, yPos)
    doc.text(item.average_monthly_consumption.toString(), 100, yPos)
    doc.text(item.current_stock.toString(), 130, yPos)
    doc.text(item.projected_need.toString(), 155, yPos)
    doc.text(item.recommended_purchase > 0 ? item.recommended_purchase.toString() : 'OK', 180, yPos)
    yPos += 8
  })
  
  addFooter(doc)
  
  const fileName = `previsao-compra-${new Date().toISOString().split('T')[0]}.pdf`
  doc.save(fileName)
}

// Nova função para Estoque Disponível
export async function exportStockToPDF(stockData: StockItem[]) {
  const doc = new jsPDF()
  let yPos = await addHeader(doc, 'Relatório de Estoque Disponível')
  
  // Resumo do estoque
  const totalItems = stockData.length
  const lowStockItems = stockData.filter(item => item.status === 'low').length
  const normalStockItems = stockData.filter(item => item.status === 'normal').length
  const highStockItems = stockData.filter(item => item.status === 'high').length
  
  doc.setFontSize(14)
  doc.text('RESUMO DO ESTOQUE', 20, yPos)
  yPos += 15
  
  doc.setFontSize(12)
  doc.text(`Total de itens: ${totalItems}`, 20, yPos)
  yPos += 10
  doc.text(`Estoque baixo: ${lowStockItems}`, 20, yPos)
  yPos += 10
  doc.text(`Estoque normal: ${normalStockItems}`, 20, yPos)
  yPos += 10
  doc.text(`Estoque alto: ${highStockItems}`, 20, yPos)
  yPos += 20
  
  // Tabela de estoque
  doc.setFontSize(14)
  doc.text('INVENTÁRIO DETALHADO', 20, yPos)
  yPos += 15
  
  // Cabeçalhos da tabela
  doc.setFontSize(9)
  doc.text('Suprimento', 20, yPos)
  doc.text('Tipo', 60, yPos)
  doc.text('Marca', 80, yPos)
  doc.text('Cor', 110, yPos)
  doc.text('Atual', 130, yPos)
  doc.text('Mín', 150, yPos)
  doc.text('Máx', 165, yPos)
  doc.text('Status', 180, yPos)
  yPos += 5
  doc.line(20, yPos, 200, yPos)
  yPos += 10
  
  stockData.forEach((item) => {
    if (yPos > 250) {
      doc.addPage()
      yPos = 20
    }
    
    doc.text(item.supply_name.substring(0, 15), 20, yPos)
    doc.text(item.supply_type, 60, yPos)
    doc.text(item.brand.substring(0, 10), 80, yPos)
    doc.text(item.color, 110, yPos)
    doc.text(item.current_quantity.toString(), 130, yPos)
    doc.text(item.minimum_quantity.toString(), 150, yPos)
    doc.text(item.maximum_quantity.toString(), 165, yPos)
    
    // Status com cor
    const statusText = item.status === 'low' ? 'BAIXO' : 
                      item.status === 'high' ? 'ALTO' : 'NORMAL'
    doc.text(statusText, 180, yPos)
    yPos += 8
  })
  
  addFooter(doc)
  
  const fileName = `estoque-disponivel-${new Date().toISOString().split('T')[0]}.pdf`
  doc.save(fileName)
}

// Nova função para Impressoras por Modelo
export async function exportPrintersByModelToPDF(printersData: PrinterByModelItem[], summary: any) {
  const doc = new jsPDF()
  let yPos = await addHeader(doc, 'Relatório de Impressoras por Modelo')
  
  // Resumo geral
  doc.setFontSize(14)
  doc.text('RESUMO GERAL', 20, yPos)
  yPos += 15
  
  doc.setFontSize(12)
  if (summary) {
    doc.text(`Total de impressoras: ${summary.total_printers}`, 20, yPos)
    yPos += 10
    doc.text(`Impressoras ativas: ${summary.active_printers}`, 20, yPos)
    yPos += 10
    doc.text(`Impressoras inativas: ${summary.inactive_printers}`, 20, yPos)
    yPos += 10
    doc.text(`Diferentes modelos: ${summary.unique_models}`, 20, yPos)
    yPos += 20
  }
  
  // Tabela de impressoras por modelo
  doc.setFontSize(14)
  doc.text('DISTRIBUIÇÃO POR MODELO', 20, yPos)
  yPos += 15
  
  // Cabeçalhos da tabela
  doc.setFontSize(10)
  doc.text('Modelo', 20, yPos)
  doc.text('Marca', 80, yPos)
  doc.text('Ativas', 120, yPos)
  doc.text('Inativas', 145, yPos)
  doc.text('Total', 170, yPos)
  doc.text('%', 190, yPos)
  yPos += 5
  doc.line(20, yPos, 200, yPos)
  yPos += 10
  
  printersData.forEach((item) => {
    if (yPos > 250) {
      doc.addPage()
      yPos = 20
    }
    
    doc.text(item.model.substring(0, 25), 20, yPos)
    doc.text(item.brand, 80, yPos)
    doc.text(item.active_printers.toString(), 120, yPos)
    doc.text(item.inactive_printers.toString(), 145, yPos)
    doc.text(item.total_printers.toString(), 170, yPos)
    doc.text(`${item.percentage.toFixed(1)}%`, 190, yPos)
    yPos += 8
  })
  
  addFooter(doc)
  
  const fileName = `impressoras-por-modelo-${new Date().toISOString().split('T')[0]}.pdf`
  doc.save(fileName)
}

// Interface para dados de relatório unificado
interface ReportPDFData {
  type: 'toners' | 'maintenance' | 'forecast' | 'printers-by-sector' | 'printer-consumption'
  data: any
  filters?: any
  title: string
  generatedBy: string
  generatedAt: Date
}

// Função principal para gerar PDFs dos novos relatórios
export async function generateReportPDF(reportData: ReportPDFData): Promise<Buffer> {
  const doc = new jsPDF()
  
  switch (reportData.type) {
    case 'toners':
      return await generateTonerReportPDF(doc, reportData)
    case 'maintenance':
      return await generateMaintenanceReportPDF(doc, reportData)
    case 'forecast':
      return await generateForecastReportPDF(doc, reportData)
    case 'printers-by-sector':
      return await generatePrintersBySectorReportPDF(doc, reportData)
    case 'printer-consumption':
      return await generatePrinterConsumptionReportPDF(doc, reportData)
    default:
      throw new Error(`Tipo de relatório não suportado: ${reportData.type}`)
  }
}

// Relatório de Toners
async function generateTonerReportPDF(doc: jsPDF, reportData: ReportPDFData): Promise<Buffer> {
  let yPos = await addHeader(doc, reportData.title)
  
  // Verificar se os dados estão no formato correto
  let toners = reportData.data
  let stats = null
  
  // Se os dados vêm no formato { supplies, stats }, usar essa estrutura
  if (reportData.data && typeof reportData.data === 'object' && reportData.data.supplies) {
    toners = reportData.data.supplies
    stats = reportData.data.stats
  }
  // Se os dados vêm como array direto, calcular estatísticas
  else if (Array.isArray(reportData.data)) {
    toners = reportData.data
    stats = {
      total: toners.length,
      baixoEstoque: toners.filter((t: any) => t.status === 'baixo').length,
      totalQuantidade: toners.reduce((sum: number, t: any) => sum + (t.quantity || 0), 0),
      marcas: [...new Set(toners.map((t: any) => t.brand))].length
    }
  }
  
  const filters = reportData.filters || {}
  
  // Informações dos filtros aplicados
  if (Object.keys(filters).length > 0) {
    doc.setFontSize(10)
    doc.text('Filtros aplicados:', 20, yPos)
    yPos += 8
    if (filters.filter) doc.text(`• Busca: ${filters.filter}`, 25, yPos), yPos += 6
    if (filters.category && filters.category !== 'all') doc.text(`• Categoria: ${filters.category}`, 25, yPos), yPos += 6
    if (filters.showLowStock) doc.text(`• Apenas estoque baixo`, 25, yPos), yPos += 6
    yPos += 10
  }
  
  // Estatísticas gerais
  if (stats) {
    doc.setFontSize(14)
    doc.text('RESUMO GERAL', 20, yPos)
    yPos += 15
    
    doc.setFontSize(12)
    doc.text(`Total de toners: ${stats.total}`, 20, yPos)
    yPos += 10
    doc.text(`Toners com estoque baixo: ${stats.baixoEstoque}`, 20, yPos)
    yPos += 10
    doc.text(`Quantidade total em estoque: ${stats.totalQuantidade}`, 20, yPos)
    yPos += 10
    doc.text(`Marcas diferentes: ${stats.marcas}`, 20, yPos)
    yPos += 20
  }
  
  // Tabela de toners
  doc.setFontSize(14)
  doc.text('INVENTÁRIO DETALHADO', 20, yPos)
  yPos += 15
  
  // Cabeçalhos
  doc.setFontSize(9)
  doc.text('Modelo', 20, yPos)
  doc.text('Marca', 60, yPos)
  doc.text('Cor', 90, yPos)
  doc.text('Qtd', 110, yPos)
  doc.text('Mín', 130, yPos)
  doc.text('Status', 150, yPos)
  doc.text('Dias Rest.', 180, yPos)
  yPos += 5
  doc.line(20, yPos, 200, yPos)
  yPos += 10
  
  toners.forEach((toner: any) => {
    if (yPos > 250) {
      doc.addPage()
      yPos = 20
    }
    
    // Usar os nomes de propriedades corretos do frontend
    doc.text((toner.model || toner.modelo || '').substring(0, 15), 20, yPos)
    doc.text((toner.brand || toner.marca || '').substring(0, 12), 60, yPos)
    doc.text(toner.color || toner.cor || '', 90, yPos)
    doc.text((toner.quantity || toner.quantidade || 0).toString(), 110, yPos)
    doc.text((toner.minimum_stock || toner.quantidade_minima || 0).toString(), 130, yPos)
    doc.text(toner.status === 'baixo' ? 'BAIXO' : 'OK', 150, yPos)
    doc.text((toner.estimated_days || 0).toString() + 'd', 180, yPos)
    yPos += 8
  })
  
  await addFooter(doc)
  
  return Buffer.from(doc.output('arraybuffer'))
}

// Relatório de Consumo de Toner por Impressora
async function generatePrinterConsumptionReportPDF(doc: jsPDF, reportData: ReportPDFData): Promise<Buffer> {
  await addHeader(doc, reportData.title || 'Relatório de Consumo de Toner por Impressora')
  
  let yPos = 60
  const printers = reportData.data || []
  
  // Informações do filtro
  if (reportData.filters) {
    doc.setFontSize(10)
    doc.setTextColor(100, 100, 100)
    
    if (reportData.filters.period) {
      doc.text(`Período: ${reportData.filters.period} dias`, 20, yPos)
      yPos += 5
    }
    
    if (reportData.filters.sector && reportData.filters.sector !== 'all') {
      doc.text(`Setor: ${reportData.filters.sector}`, 20, yPos)
      yPos += 5
    }
    
    yPos += 10
  }
  
  // Título da tabela
  doc.setFontSize(12)
  doc.setTextColor(0, 0, 0)
  doc.text('Consumo por Impressora', 20, yPos)
  yPos += 10
  
  // Cabeçalho da tabela
  doc.setFontSize(7)
  doc.setFont('helvetica', 'bold')
  doc.text('Impressora', 20, yPos)
  doc.text('Modelo', 65, yPos)
  doc.text('Setor', 95, yPos)
  doc.text('Subsetor', 120, yPos)
  doc.text('Responsável', 145, yPos)
  doc.text('Tags', 170, yPos)
  doc.text('Consumo', 185, yPos)
  yPos += 5
  
  // Linha separadora
  doc.line(20, yPos, 200, yPos)
  yPos += 5
  
  // Dados das impressoras
  doc.setFont('helvetica', 'normal')
  printers.slice(0, 25).forEach((printer: any, index: number) => {
    if (yPos > 270) {
      doc.addPage()
      yPos = 30
    }
    
    const printerName = printer.printer_name || 'N/A'
    const model = printer.printer_model || 'N/A'
    const sector = printer.sector_name || 'N/A'
    const subsector = printer.subsector_name || 'N/A'
    const responsible = printer.subsector_responsible || 'N/A'
    const tags = Array.isArray(printer.tags) ? printer.tags.join(', ') : (printer.tags || 'N/A')
    const consumption = printer.total_consumption || 0
    
    doc.text(printerName.substring(0, 18), 20, yPos)
    doc.text(model.substring(0, 12), 65, yPos)
    doc.text(sector.substring(0, 10), 95, yPos)
    doc.text(subsector.substring(0, 10), 120, yPos)
    doc.text(responsible.substring(0, 10), 145, yPos)
    doc.text(tags.substring(0, 8), 170, yPos)
    doc.text(consumption.toString(), 185, yPos)
    
    yPos += 5
  })
  
  if (printers.length > 25) {
    yPos += 5
    doc.text(`... e mais ${printers.length - 25} impressoras`, 20, yPos)
  }
  
  await addFooter(doc)
  
  return Buffer.from(doc.output('arraybuffer'))
}

// Relatório de Manutenção
async function generateMaintenanceReportPDF(doc: jsPDF, reportData: ReportPDFData): Promise<Buffer> {
  let yPos = await addHeader(doc, reportData.title)
  
  const { maintenance, stats, chartData } = reportData.data
  const filters = reportData.filters || {}
  
  // Filtros aplicados
  if (Object.keys(filters).length > 0) {
    doc.setFontSize(10)
    doc.text('Filtros aplicados:', 20, yPos)
    yPos += 8
    if (filters.printer_id) doc.text(`• Impressora ID: ${filters.printer_id}`, 25, yPos), yPos += 6
    if (filters.start_date) doc.text(`• Data inicial: ${formatDate(filters.start_date)}`, 25, yPos), yPos += 6
    if (filters.end_date) doc.text(`• Data final: ${formatDate(filters.end_date)}`, 25, yPos), yPos += 6
    if (filters.empresa) doc.text(`• Empresa: ${filters.empresa}`, 25, yPos), yPos += 6
    yPos += 10
  }
  
  // Estatísticas
  doc.setFontSize(14)
  doc.text('RESUMO GERAL', 20, yPos)
  yPos += 15
  
  doc.setFontSize(12)
  doc.text(`Total de manutenções: ${stats.total}`, 20, yPos)
  yPos += 10
  doc.text(`Custo total: ${formatCurrency(stats.custoTotal)}`, 20, yPos)
  yPos += 10
  doc.text(`Custo médio: ${formatCurrency(stats.custoMedio)}`, 20, yPos)
  yPos += 10
  doc.text(`Empresas prestadoras: ${stats.empresas}`, 20, yPos)
  yPos += 10
  doc.text(`Impressoras atendidas: ${stats.impressorasAtendidas}`, 20, yPos)
  yPos += 20
  
  // Tabela de manutenções
  doc.setFontSize(14)
  doc.text('HISTÓRICO DE MANUTENÇÕES', 20, yPos)
  yPos += 15
  
  // Cabeçalhos
  doc.setFontSize(9)
  doc.text('Data', 20, yPos)
  doc.text('Impressora', 50, yPos)
  doc.text('Tipo', 90, yPos)
  doc.text('Empresa', 120, yPos)
  doc.text('Custo', 160, yPos)
  doc.text('Status', 180, yPos)
  yPos += 5
  doc.line(20, yPos, 200, yPos)
  yPos += 10
  
  maintenance.slice(0, 20).forEach((item: any) => {
    if (yPos > 250) {
      doc.addPage()
      yPos = 20
    }
    
    doc.text(formatDate(item.date), 20, yPos)
    doc.text((item.printer_name || 'N/A').substring(0, 12), 50, yPos)
    doc.text((item.description || 'N/A').substring(0, 10), 90, yPos)
    doc.text((item.company || 'N/A').substring(0, 12), 120, yPos)
    doc.text(formatCurrency(item.cost || 0), 160, yPos)
    doc.text(item.status || 'N/A', 180, yPos)
    yPos += 8
  })
  
  if (maintenance.length > 20) {
    yPos += 5
    doc.text(`... e mais ${maintenance.length - 20} registros`, 20, yPos)
  }
  
  await addFooter(doc)
  return Buffer.from(doc.output('arraybuffer'))
}

// Relatório de Previsão
async function generateForecastReportPDF(doc: jsPDF, reportData: ReportPDFData): Promise<Buffer> {
  let yPos = await addHeader(doc, reportData.title)
  
  const { forecasts, stats, period } = reportData.data
  
  // Informações do período
  doc.setFontSize(12)
  doc.text(`Período de análise: ${period} meses`, 20, yPos)
  yPos += 20
  
  // Estatísticas
  doc.setFontSize(14)
  doc.text('RESUMO DA PREVISÃO', 20, yPos)
  yPos += 15
  
  doc.setFontSize(12)
  doc.text(`Toners analisados: ${stats.tonersAnalyzed}`, 20, yPos)
  yPos += 10
  doc.text(`Consumo total no período: ${stats.totalConsumption}`, 20, yPos)
  yPos += 10
  doc.text(`Toners críticos: ${stats.criticalToners}`, 20, yPos)
  yPos += 10
  doc.text(`Toners alta prioridade: ${stats.highPriorityToners}`, 20, yPos)
  yPos += 20
  
  // Tabela de previsões
  doc.setFontSize(14)
  doc.text('PREVISÕES DETALHADAS', 20, yPos)
  yPos += 15
  
  // Cabeçalhos
  doc.setFontSize(9)
  doc.text('Toner', 20, yPos)
  doc.text('Consumo/Mês', 60, yPos)
  doc.text('Estoque', 90, yPos)
  doc.text('6 Meses', 110, yPos)
  doc.text('12 Meses', 135, yPos)
  doc.text('Comprar 6M', 160, yPos)
  doc.text('Urgência', 185, yPos)
  yPos += 5
  doc.line(20, yPos, 200, yPos)
  yPos += 10
  
  forecasts.slice(0, 15).forEach((forecast: any) => {
    if (yPos > 250) {
      doc.addPage()
      yPos = 20
    }
    
    doc.text(forecast.toner.modelo.substring(0, 15), 20, yPos)
    doc.text(forecast.consumption.avgMonthly.toFixed(1), 60, yPos)
    doc.text(forecast.stock.current.toString(), 90, yPos)
    doc.text(forecast.forecast.sixMonths.toString(), 110, yPos)
    doc.text(forecast.forecast.twelveMonths.toString(), 135, yPos)
    doc.text(forecast.recommendations.buyFor6Months.toString(), 160, yPos)
    
    const urgencyText = forecast.recommendations.urgency === 'critica' ? 'CRÍTICA' :
                       forecast.recommendations.urgency === 'alta' ? 'ALTA' :
                       forecast.recommendations.urgency === 'media' ? 'MÉDIA' : 'NORMAL'
    doc.text(urgencyText, 185, yPos)
    yPos += 8
  })
  
  await addFooter(doc)
  return Buffer.from(doc.output('arraybuffer'))
}

// Relatório de Impressoras por Setor
async function generatePrintersBySectorReportPDF(doc: jsPDF, reportData: ReportPDFData): Promise<Buffer> {
  let yPos = await addHeader(doc, reportData.title)
  
  const { printers, sectorAnalysis, stats } = reportData.data
  const filters = reportData.filters || {}
  
  // Filtros aplicados
  if (Object.keys(filters).length > 0) {
    doc.setFontSize(10)
    doc.text('Filtros aplicados:', 20, yPos)
    yPos += 8
    if (filters.sector_id) doc.text(`• Setor ID: ${filters.sector_id}`, 25, yPos), yPos += 6
    if (filters.subsector_id) doc.text(`• Subsetor ID: ${filters.subsector_id}`, 25, yPos), yPos += 6
    if (filters.marca) doc.text(`• Marca: ${filters.marca}`, 25, yPos), yPos += 6
    if (filters.modelo) doc.text(`• Modelo: ${filters.modelo}`, 25, yPos), yPos += 6
    yPos += 10
  }
  
  // Estatísticas gerais
  doc.setFontSize(14)
  doc.text('RESUMO GERAL', 20, yPos)
  yPos += 15
  
  doc.setFontSize(12)
  doc.text(`Total de impressoras: ${stats.totalPrinters}`, 20, yPos)
  yPos += 10
  doc.text(`Impressoras ativas: ${stats.activePrinters}`, 20, yPos)
  yPos += 10
  doc.text(`Impressoras inativas: ${stats.inactivePrinters}`, 20, yPos)
  yPos += 10
  doc.text(`Setores: ${stats.totalSectors}`, 20, yPos)
  yPos += 10
  doc.text(`Consumo total (6 meses): ${stats.totalConsumption}`, 20, yPos)
  yPos += 10
  doc.text(`Consumo médio por impressora: ${stats.avgConsumptionPerPrinter}`, 20, yPos)
  yPos += 20
  
  // Análise por setor
  doc.setFontSize(14)
  doc.text('ANÁLISE POR SETOR', 20, yPos)
  yPos += 15
  
  sectorAnalysis.forEach((sector: any) => {
    if (yPos > 230) {
      doc.addPage()
      yPos = 20
    }
    
    doc.setFontSize(12)
    doc.text(`${sector.sector.nome}`, 20, yPos)
    yPos += 10
    
    doc.setFontSize(10)
    doc.text(`• Total: ${sector.stats.total} | Ativas: ${sector.stats.ativas} | Inativas: ${sector.stats.inativas}`, 25, yPos)
    yPos += 8
    doc.text(`• Consumo total: ${sector.stats.totalConsumption} | Média: ${sector.stats.avgConsumption}`, 25, yPos)
    yPos += 15
  })
  
  // Tabela detalhada de impressoras
  if (yPos > 200) {
    doc.addPage()
    yPos = 20
  }
  
  doc.setFontSize(14)
  doc.text('IMPRESSORAS DETALHADAS', 20, yPos)
  yPos += 15
  
  // Cabeçalhos
  doc.setFontSize(9)
  doc.text('Modelo', 20, yPos)
  doc.text('Marca', 50, yPos)
  doc.text('Setor', 80, yPos)
  doc.text('Status', 110, yPos)
  doc.text('Consumo 6M', 135, yPos)
  doc.text('Nível', 165, yPos)
  doc.text('Patrimônio', 185, yPos)
  yPos += 5
  doc.line(20, yPos, 200, yPos)
  yPos += 10
  
  printers.slice(0, 20).forEach((printer: any) => {
    if (yPos > 250) {
      doc.addPage()
      yPos = 20
    }
    
    doc.text(printer.modelo.substring(0, 12), 20, yPos)
    doc.text(printer.marca.substring(0, 10), 50, yPos)
    doc.text(printer.sector_info.nome.substring(0, 10), 80, yPos)
    doc.text(printer.status, 110, yPos)
    doc.text(printer.consumption.total6Months.toString(), 135, yPos)
    doc.text(printer.consumption.level.toUpperCase(), 165, yPos)
    doc.text(printer.patrimonio?.substring(0, 8) || 'N/A', 185, yPos)
    yPos += 8
  })
  
  if (printers.length > 20) {
    yPos += 5
    doc.text(`... e mais ${printers.length - 20} impressoras`, 20, yPos)
  }
  
  await addFooter(doc)
  return Buffer.from(doc.output('arraybuffer'))
}