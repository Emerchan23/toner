# 🐳 Guia de Uso da Imagem Docker - Sistema Toner

## ✅ Nova Imagem Docker Criada com Sucesso!

A nova imagem Docker do Sistema Toner foi criada e testada com sucesso. A aplicação está funcionando corretamente na porta 4120.

### 📋 Informações da Imagem

- **Nome da Imagem**: `emerchan2025/supra:latest`
- **Tamanho**: 280MB
- **Porta**: 4120
- **Status**: ✅ Funcionando

### 🚀 Como Usar a Nova Imagem

#### Opção 1: Docker Run (Simples)
```bash
docker run --rm -p 4120:4120 emerchan2025/supra:latest
```

#### Opção 2: Docker Run com Volume (Recomendado)
```bash
docker run --rm -p 4120:4120 -v "c:\Users\Adm\Desktop\Gestão Toner\banco de dados:/app/database" emerchan2025/supra:latest
```

#### Opção 3: Docker Compose (Produção)
```bash
docker-compose up
```

### 🔧 Configurações Importantes

#### Variáveis de Ambiente
- `NODE_ENV=production`
- `PORT=4120`
- `TZ=America/Sao_Paulo`
- `DATABASE_PATH=/app/database/supply-management.json`
- `NEXTAUTH_URL=http://localhost:4120`
- `NEXTAUTH_SECRET=your-secret-key-here-change-this`

#### Volumes
- **Database**: `/app/database` - Para persistir dados
- **Logs**: `/app/logs` - Para logs da aplicação

### 🌐 Acesso à Aplicação

Após iniciar o container, acesse:
- **URL**: http://localhost:4120
- **Login**: admin
- **Senha**: admin123

### 📊 Funcionalidades Verificadas

✅ **Sistema de Notificações**: Funcionando com dados reais
✅ **Banco de Dados**: Criação automática do banco JSON
✅ **Usuário Admin**: Criação automática na primeira execução
✅ **Interface Web**: Carregando corretamente
✅ **APIs**: Todas funcionando
✅ **Autenticação**: Sistema de login operacional

### 🔍 Logs e Debug

Para visualizar os logs do container:
```bash
docker logs [CONTAINER_ID]
```

Para acessar o container:
```bash
docker exec -it [CONTAINER_ID] /bin/sh
```

### 🛠️ Comandos Úteis

#### Parar todos os containers
```bash
docker-compose down
```

#### Remover volumes (CUIDADO: apaga dados)
```bash
docker-compose down -v
```

#### Verificar containers em execução
```bash
docker ps
```

#### Verificar imagens disponíveis
```bash
docker images
```

### 📝 Notas Importantes

1. **Primeira Execução**: O sistema cria automaticamente:
   - Banco de dados JSON
   - Usuário administrador (admin/admin123)
   - Estrutura de diretórios necessária

2. **Persistência de Dados**: Use volumes para manter os dados entre reinicializações

3. **Porta**: Certifique-se de que a porta 4120 está disponível

4. **Recursos**: O container usa até 512MB de RAM e 1 CPU

### 🎯 Status da Implementação

- ✅ Dockerfile otimizado com Node.js 18 Alpine
- ✅ Build multi-stage para reduzir tamanho
- ✅ Configuração standalone do Next.js
- ✅ Docker Compose configurado
- ✅ Volumes para persistência
- ✅ Healthcheck implementado
- ✅ Variáveis de ambiente configuradas
- ✅ Usuário não-root para segurança
- ✅ Timezone configurado para Brasil

### 🔄 Atualizações Incluídas

Esta nova imagem inclui todas as atualizações recentes:
- Sistema de notificações baseado em dados reais
- Melhorias na interface de usuário
- Correções de bugs
- Otimizações de performance
- Novos componentes e funcionalidades

---

**Data de Criação**: 21/10/2025
**Versão**: Latest
**Status**: ✅ Pronto para Produção