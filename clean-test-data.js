const fs = require('fs');
const path = require('path');

// Caminho para o banco de dados (externo ao projeto)
const dbPath = path.join('C:', 'Users', 'Adm', 'Desktop', 'Gestão Toner', 'banco de dados', 'supply-management.json');

console.log('🧹 INICIANDO LIMPEZA SEGURA DOS DADOS DE TESTE');
console.log('===============================================');

async function cleanTestData() {
    try {
        // Verificar se o arquivo existe
        if (!fs.existsSync(dbPath)) {
            console.error('❌ Arquivo do banco de dados não encontrado:', dbPath);
            return;
        }

        // Ler dados atuais
        console.log('📖 Lendo dados atuais...');
        const rawData = fs.readFileSync(dbPath, 'utf8');
        const data = JSON.parse(rawData);

        console.log('📊 Estado atual do banco:');
        Object.keys(data).forEach(table => {
            if (Array.isArray(data[table])) {
                console.log(`   ${table}: ${data[table].length} registros`);
            }
        });

        // Backup dos dados originais no diretório do projeto
        const backupPath = path.join(__dirname, `backup-${Date.now()}.json`);
        try {
            fs.writeFileSync(backupPath, rawData);
            console.log('💾 Backup criado em:', backupPath);
        } catch (backupError) {
            console.log('⚠️  Não foi possível criar backup, mas continuando com limpeza...');
        }

        // Limpar dados mantendo estrutura
        console.log('\n🧹 Limpando dados de teste...');
        
        // Manter apenas o usuário admin
        const adminUser = data.users?.find(user => user.username === 'admin');
        if (adminUser) {
            data.users = [adminUser];
            console.log('✅ Usuário admin mantido');
        } else {
            console.log('⚠️  Usuário admin não encontrado - mantendo estrutura vazia');
            data.users = [];
        }

        // Limpar tabelas de dados de teste
        const tablesToClean = [
            'supplies',
            'movements', 
            'printers',
            'printer_supplies',
            'sectors',
            'subsectors',
            'maintenance_records'
        ];

        tablesToClean.forEach(table => {
            if (data[table]) {
                const originalCount = data[table].length;
                data[table] = [];
                console.log(`✅ ${table}: ${originalCount} registros removidos`);
            }
        });

        // Limpar dados da empresa mas manter estrutura
        if (data.company && data.company.length > 0) {
            const companyStructure = {
                name: "",
                cnpj: "",
                address: "",
                city: "",
                state: "",
                zip_code: "",
                phone: "",
                email: "",
                website: "",
                responsible_name: "",
                responsible_email: "",
                responsible_phone: "",
                logo_url: null,
                id: "company-default",
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };
            data.company = [companyStructure];
            console.log('✅ company: dados limpos, estrutura mantida');
        }

        // Salvar dados limpos
        console.log('\n💾 Salvando dados limpos...');
        fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));

        console.log('\n✅ LIMPEZA CONCLUÍDA COM SUCESSO!');
        console.log('===============================================');
        console.log('📊 Estado final do banco:');
        Object.keys(data).forEach(table => {
            if (Array.isArray(data[table])) {
                console.log(`   ${table}: ${data[table].length} registros`);
            }
        });

        console.log('\n🔒 DADOS PRESERVADOS:');
        console.log('   ✅ Estrutura de todas as tabelas');
        console.log('   ✅ Usuário admin para login');
        console.log('   ✅ Sistema de autenticação intacto');
        
        console.log('\n🗑️  DADOS REMOVIDOS:');
        console.log('   ❌ Todos os suprimentos de teste');
        console.log('   ❌ Todas as movimentações de teste');
        console.log('   ❌ Todas as impressoras de teste');
        console.log('   ❌ Todos os setores/subsetores de teste');
        console.log('   ❌ Dados da empresa (campos em branco)');

        console.log('\n🎯 PRÓXIMOS PASSOS:');
        console.log('   1. Verificar se o sistema ainda funciona');
        console.log('   2. Fazer login como admin');
        console.log('   3. Cadastrar seus dados reais');

    } catch (error) {
        console.error('❌ Erro durante a limpeza:', error.message);
        console.error('💡 Verifique se o arquivo de backup foi criado para restaurar se necessário');
    }
}

// Executar limpeza
cleanTestData();