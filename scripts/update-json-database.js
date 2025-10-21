const fs = require('fs')
const path = require('path')

// Caminho do banco de dados JSON
const dbPath = path.resolve(process.cwd(), "..", "banco de dados", "supply-management.json")

console.log('=== ATUALIZANDO BANCO JSON PARA NOTIFICAÇÕES ===')
console.log(`Caminho do banco: ${dbPath}`)

// Ler dados atuais
function readDatabase() {
  try {
    const data = fs.readFileSync(dbPath, 'utf-8')
    return JSON.parse(data)
  } catch (error) {
    console.error('Erro ao ler banco:', error)
    return null
  }
}

// Escrever dados
function writeDatabase(data) {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2))
    return true
  } catch (error) {
    console.error('Erro ao escrever banco:', error)
    return false
  }
}

// Função para gerar ID único
function generateId(prefix = 'item') {
  return `${prefix}-${Math.random().toString(36).substr(2, 8)}`
}

// Atualizar estrutura do banco
function updateDatabaseStructure() {
  const db = readDatabase()
  if (!db) {
    console.error('❌ Não foi possível ler o banco de dados')
    return false
  }

  console.log('📊 Estrutura atual do banco:')
  Object.keys(db).forEach(table => {
    console.log(`  - ${table}: ${Array.isArray(db[table]) ? db[table].length : 'não é array'} registros`)
  })

  // Adicionar tabela notifications se não existir
  if (!db.notifications) {
    console.log('➕ Criando tabela notifications...')
    db.notifications = [
      {
        id: "notification-1",
        user_id: "1",
        type: "low_toner_stock",
        title: "Estoque baixo de toner",
        message: "TK - 1175 está com estoque baixo (3 unidades)",
        priority: "high",
        read: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: "notification-2", 
        user_id: "user-14043a3e",
        type: "damaged_printer",
        title: "Impressora com problema",
        message: "Impressora com status 'Pendente' para manutenção",
        priority: "high",
        read: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ]
  } else {
    console.log('✅ Tabela notifications já existe')
  }

  // Adicionar tabela user_notification_preferences se não existir
  if (!db.user_notification_preferences) {
    console.log('➕ Criando tabela user_notification_preferences...')
    
    // Tipos de notificação disponíveis
    const notificationTypes = [
      'low_toner_stock',
      'low_ink_stock', 
      'damaged_printer',
      'high_consumption',
      'zero_supplies',
      'pending_maintenance'
    ]

    // Buscar usuários ativos
    const activeUsers = db.users.filter(user => user.active === true)
    console.log(`👥 Usuários ativos encontrados: ${activeUsers.length}`)

    db.user_notification_preferences = []

    // Criar preferências para cada usuário ativo
    activeUsers.forEach(user => {
      console.log(`  Criando preferências para usuário: ${user.username} (ID: ${user.id})`)
      
      notificationTypes.forEach(type => {
        const preference = {
          id: generateId('pref'),
          user_id: user.id.toString(),
          notification_type: type,
          enabled: type !== 'high_consumption', // high_consumption desabilitado por padrão
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
        db.user_notification_preferences.push(preference)
      })
    })

    console.log(`✅ Criadas ${db.user_notification_preferences.length} preferências de notificação`)
  } else {
    console.log('✅ Tabela user_notification_preferences já existe')
  }

  // Adicionar campo priority às notificações existentes se não existir
  if (db.notifications && db.notifications.length > 0) {
    let updated = false
    db.notifications.forEach(notification => {
      if (!notification.priority) {
        notification.priority = 'medium'
        updated = true
      }
    })
    if (updated) {
      console.log('✅ Campo priority adicionado às notificações existentes')
    }
  }

  // Salvar alterações
  const saved = writeDatabase(db)
  
  if (saved) {
    console.log('✅ Banco de dados atualizado com sucesso!')
    console.log('\n📊 Nova estrutura do banco:')
    Object.keys(db).forEach(table => {
      console.log(`  - ${table}: ${Array.isArray(db[table]) ? db[table].length : 'não é array'} registros`)
    })
    return true
  } else {
    console.log('❌ Erro ao salvar alterações no banco')
    return false
  }
}

// Executar atualização
if (require.main === module) {
  updateDatabaseStructure()
}

module.exports = { updateDatabaseStructure }