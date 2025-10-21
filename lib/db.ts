import { randomUUID } from "crypto"
import path from "path"
import fs from "fs"
import bcrypt from "bcryptjs"
import { toSaoPauloISO } from './utils'

// Inicializar banco de dados usando JSON como fallback
let db: any = null
let dbPath: string = ""

export async function getDb() {
  if (!db) {
    // Verificar se estamos rodando no Docker (variável de ambiente DATABASE_PATH)
    const dockerDbPath = process.env.DATABASE_PATH
    
    let externalDbDir: string
    let externalDbPath: string
    
    if (dockerDbPath) {
      // Rodando no Docker - usar o caminho do volume mapeado
      externalDbPath = dockerDbPath
      externalDbDir = path.dirname(dockerDbPath)
      console.log(`[v0] Running in Docker - using mapped volume path: ${dockerDbPath}`)
    } else {
      // Rodando localmente - usar pasta externa "banco de dados"
      externalDbDir = path.resolve(process.cwd(), "..", "banco de dados")
      externalDbPath = path.join(externalDbDir, "supply-management.json")
      console.log(`[v0] Running locally - using external directory: ${externalDbDir}`)
    }
    
    console.log(`[v0] Attempting to create JSON database at EXTERNAL path ONLY: ${externalDbPath}`)
    console.log(`[v0] External directory: ${externalDbDir}`)
    
    // Validação: Garantir que NÃO estamos tentando criar dentro da pasta do sistema (apenas para ambiente local)
    if (!dockerDbPath) {
      const systemDir = path.resolve(process.cwd())
      if (externalDbPath.startsWith(systemDir)) {
        throw new Error(`❌ ERRO: Tentativa de criar banco dentro da pasta do sistema (${systemDir}). O banco DEVE ficar na pasta externa "banco de dados".`)
      }
    }
    
    try {
      // Garantir que o diretório externo existe
      if (!fs.existsSync(externalDbDir)) {
        console.log(`[v0] Creating external directory: ${externalDbDir}`)
        fs.mkdirSync(externalDbDir, { recursive: true })
      }
      
      // Verificar se conseguimos escrever no diretório externo
      const testFile = path.join(externalDbDir, "test-write.tmp")
      fs.writeFileSync(testFile, "test")
      fs.unlinkSync(testFile)
      console.log(`[v0] External directory is writable: ${externalDbDir}`)
      
      // Definir caminho do banco APENAS na pasta externa
      dbPath = externalDbPath
      
      // Inicializar arquivo JSON se não existir
      if (!fs.existsSync(dbPath)) {
        const initialData = {
          supplies: [],
          movements: [],
          printers: [],
          printer_supplies: [],
          sectors: [],
          subsectors: [],
          maintenance_records: [],
          users: [],
          company: [],
          notifications: [],
          user_notification_preferences: []
        }
        fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2))
      }
      
      // Verificar se o arquivo foi realmente criado na pasta externa
      if (!fs.existsSync(dbPath)) {
        throw new Error("❌ ERRO: Não foi possível criar o arquivo do banco na pasta externa")
      }
      
      console.log(`[v0] ✅ JSON Database created successfully at EXTERNAL path: ${dbPath}`)
      
      // Criar objeto de banco de dados simulado
      db = new JSONDatabase(dbPath)
      
      // Inicializar usuário admin automaticamente
      await initializeAdminUser(db)
      
    } catch (error) {
      console.error(`[v0] ❌ ERRO CRÍTICO: Falha ao inicializar banco na pasta externa:`, error)
      throw new Error(`❌ SISTEMA FALHOU: Não foi possível criar o banco de dados na pasta externa "banco de dados". O sistema NÃO funcionará sem o banco na pasta externa. Erro: ${error}`)
    }
  }
  return db
}

// Classe para simular banco de dados usando JSON
export class JSONDatabase {
  private filePath: string

  constructor(filePath?: string) {
    this.filePath = filePath || dbPath
  }

  // Add missing methods for compatibility
  getPrinters(): any[] {
    const data = this.readData()
    return (data as any).printers || []
  }

  getSupplies(): any[] {
    const data = this.readData()
    return (data as any).supplies || []
  }
  
  private readData() {
    try {
      const data = fs.readFileSync(this.filePath, 'utf-8')
      const parsed = JSON.parse(data)
      console.log(`[DEBUG] Database file read successfully. Keys: ${Object.keys(parsed).join(', ')}`)
      // Garantir que todas as tabelas existam
      const result = {
        supplies: parsed.supplies || [],
        movements: parsed.movements || [],
        printers: parsed.printers || [],
        printer_supplies: parsed.printer_supplies || [],
        sectors: parsed.sectors || [],
        subsectors: parsed.subsectors || [],
        maintenance_records: parsed.maintenance_records || [],
        users: parsed.users || [],
        company: parsed.company || [],
        notifications: parsed.notifications || [],
        user_notification_preferences: parsed.user_notification_preferences || []
      }
      console.log(`[DEBUG] Data counts - printers: ${result.printers.length}, sectors: ${result.sectors.length}, subsectors: ${result.subsectors.length}`)
      return result
    } catch (error) {
      console.error('Error reading JSON database:', error)
      return {
        supplies: [],
        movements: [],
        printers: [],
        printer_supplies: [],
        sectors: [],
        subsectors: [],
        maintenance_records: [],
        users: [],
        company: [],
        notifications: [],
        user_notification_preferences: []
      }
    }
  }
  
  private writeData(data: any) {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2))
    } catch (error) {
      console.error('Error writing JSON database:', error)
    }
  }

  // Método para buscar todos os registros de uma tabela
  async findAll(table: string, filters?: any): Promise<any[]> {
    const data = this.readData()
    let records = (data as any)[table] || []
    
    console.log(`[DEBUG] findAll(${table}): ${records.length} records found`)
    if (records.length > 0) {
      console.log(`[DEBUG] First record sample:`, JSON.stringify(records[0], null, 2))
    }
    
    if (filters) {
      records = records.filter((record: any) => {
        return Object.keys(filters).every(key => {
          if (filters[key] === undefined) return true
          return record[key] === filters[key]
        })
      })
    }
    
    return records
  }

  // Método para buscar múltiplos registros com filtros (alias para findAll)
  async findMany(table: string, filters?: any): Promise<any[]> {
    return this.findAll(table, filters)
  }

  // Método para buscar um registro por ID
  async findById(table: string, id: string): Promise<any> {
    const data = this.readData()
    const records = (data as any)[table] || []
    return records.find((record: any) => record.id === id) || null
  }

  // Método para inserir um novo registro
  async insert(table: string, record: any): Promise<any> {
    const data = this.readData()
    if (!(data as any)[table]) (data as any)[table] = []
    
    const newRecord = {
      ...record,
      id: record.id || generateId(table.slice(0, -1)), // Remove 's' do final
      created_at: record.created_at || toSaoPauloISO(),
      updated_at: record.updated_at || toSaoPauloISO()
    }
    
    // Garantir que setores tenham o campo is_deposit
    if (table === 'sectors' && !newRecord.hasOwnProperty('is_deposit')) {
      newRecord.is_deposit = false
    }
    
    (data as any)[table].push(newRecord)
    this.writeData(data)
    return newRecord
  }

  // Método para atualizar um registro
  async update(table: string, id: string, updates: any): Promise<any> {
    const data = this.readData()
    const records = (data as any)[table] || []
    const index = records.findIndex((record: any) => record.id === id)
    
    if (index === -1) return null
    
    const updatedRecord = {
      ...records[index],
      ...updates,
      updated_at: toSaoPauloISO()
    }
    
    // Garantir que setores tenham o campo is_deposit
    if (table === 'sectors' && !updatedRecord.hasOwnProperty('is_deposit')) {
      updatedRecord.is_deposit = false
    }
    
    records[index] = updatedRecord
    this.writeData(data)
    return records[index]
  }

  // Método para deletar um registro
  async delete(table: string, id: string): Promise<boolean> {
    const data = this.readData()
    const records = (data as any)[table] || []
    const index = records.findIndex((record: any) => record.id === id)
    
    if (index === -1) return false
    
    records.splice(index, 1)
    this.writeData(data)
    return true
  }

  // Método para contar registros
  async count(table: string, filters?: any): Promise<number> {
    const records = await this.findAll(table, filters)
    return records.length
  }
  
  async get(query: string): Promise<any> {
    const data = this.readData()
    
    // Simular queries básicas
    if (query.includes('COUNT(*) as count FROM supplies')) {
      return { count: (data as any).supplies.length }
    }
    
    if (query.includes('COUNT(*) as count FROM printers WHERE status = \'ativo\'')) {
      return { count: (data as any).printers.filter((p: any) => p.status === 'ativo').length }
    }
    
    if (query.includes('COUNT(*) as count FROM supplies WHERE quantity <= min_quantity')) {
      return { count: (data as any).supplies.filter((s: any) => s.quantity <= s.min_quantity).length }
    }
    
    return { count: 0 }
  }
  
  async all(query: string, params?: any[]): Promise<any[]> {
    const data = this.readData()
    
    // Simular queries básicas
    if (query.includes('movements') && query.includes('saida')) {
      return [{ sector: 'Geral', total: (data as any).movements.filter((m: any) => m.type === 'saida').length }]
    }
    
    if (query.includes('supplies WHERE quantity <= min_quantity')) {
      return (data as any).supplies
        .filter((s: any) => s.quantity <= s.min_quantity)
        .slice(0, 5)
        .map((s: any) => ({
          id: s.id,
          name: s.name,
          type: s.type,
          brand: s.brand,
          model: s.model,
          current_stock: s.quantity,
          min_stock: s.min_quantity
        }))
    }
    
    // Query para buscar impressoras com JOIN
    if (query.includes('FROM printers p') && query.includes('LEFT JOIN sectors s') && query.includes('LEFT JOIN subsectors ss')) {
      const printers = (data as any).printers || []
      const sectors = (data as any).sectors || []
      const subsectors = (data as any).subsectors || []
      
      return printers.map((printer: any) => {
        const sector = sectors.find((s: any) => s.id === printer.sector_id)
        const subsector = subsectors.find((ss: any) => ss.id === printer.subsector_id)
        
        return {
          id: printer.id,
          model: printer.model,
          tag: printer.tag,
          sector_name: sector?.name || null,
          subsector_name: subsector?.name || null,
          responsible: subsector?.responsible || null
        }
      })
    }
    
    return []
  }
}

// Função para executar migrations (não necessária no sistema JSON)
export async function runMigrations() {
  // No sistema JSON, as "tabelas" são criadas automaticamente quando necessário
  // Esta função é mantida para compatibilidade, mas não faz nada
  return
}

// Utility para gerar IDs
export function generateId(prefix: string): string {
  return `${prefix}-${randomUUID().slice(0, 8)}`
}

// Utility para formatar datas no padrão brasileiro com timezone de São Paulo
export function formatDate(date: Date): string {
  // Garantir que a data seja interpretada no fuso horário de São Paulo
  const saoPauloDate = new Date(date.toLocaleString("en-US", {timeZone: "America/Sao_Paulo"}))
  
  const day = saoPauloDate.getDate().toString().padStart(2, '0')
  const month = (saoPauloDate.getMonth() + 1).toString().padStart(2, '0')
  const year = saoPauloDate.getFullYear()
  const hours = saoPauloDate.getHours().toString().padStart(2, '0')
  const minutes = saoPauloDate.getMinutes().toString().padStart(2, '0')
  const seconds = saoPauloDate.getSeconds().toString().padStart(2, '0')
  
  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`
}

export function parseDate(dateString: string): Date {
  // Criar data considerando o fuso horário de São Paulo
  const date = new Date(dateString)
  return new Date(date.toLocaleString("en-US", {timeZone: "America/Sao_Paulo"}))
}

// Função para inicializar usuário admin automaticamente
export async function initializeAdminUser(database: JSONDatabase): Promise<void> {
  try {
    console.log('[ADMIN INIT] Verificando se usuário admin existe...')
    
    // Verificar se já existe usuário admin
    const existingUsers = await database.findAll('users', { username: 'admin' })
    
    if (existingUsers.length > 0) {
      console.log('[ADMIN INIT] ✅ Usuário admin já existe, pulando criação')
      return
    }
    
    console.log('[ADMIN INIT] 🔧 Criando usuário admin automaticamente...')
    
    // Gerar hash da senha
    const password = 'admin123'
    const hashedPassword = await bcrypt.hash(password, 12)
    
    // Criar usuário admin
    const adminUser = {
      id: generateId('user'),
      username: 'admin',
      email: 'admin@sistema.com',
      password_hash: hashedPassword,
      role: 'admin',
      active: true,
      created_at: toSaoPauloISO(),
      updated_at: toSaoPauloISO()
    }
    
    // Inserir no banco
    await database.insert('users', adminUser)
    
    console.log('[ADMIN INIT] ✅ Usuário admin criado com sucesso!')
    console.log('[ADMIN INIT]   - Username: admin')
    console.log('[ADMIN INIT]   - Password: admin123')
    console.log('[ADMIN INIT]   - Email: admin@sistema.com')
    console.log('[ADMIN INIT]   - Role: admin')
    
    // Testar hash da senha
    const testPassword = await bcrypt.compare(password, hashedPassword)
    console.log(`[ADMIN INIT]   - Teste de senha: ${testPassword ? '✅ OK' : '❌ ERRO'}`)
    
  } catch (error) {
    console.error('[ADMIN INIT] ❌ Erro ao inicializar usuário admin:', error)
    throw error
  }
}
