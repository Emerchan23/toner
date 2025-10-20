# Sistema de Gestão de Toner - Docker Hub

## 📦 Imagem Docker Publicada

A imagem Docker do Sistema de Gestão de Toner está disponível no Docker Hub:

**Repositório:** `emerchan2025/supra`

## 🚀 Como Usar a Imagem

### 1. Baixar a Imagem

```bash
docker pull emerchan2025/supra:latest
```

### 2. Executar o Container

#### Opção 1: Execução Simples (dados temporários)
```bash
docker run -p 4120:4120 emerchan2025/supra:latest
```

#### Opção 2: Com Volume Persistente (recomendado)
```bash
# Criar diretório para dados
mkdir -p ./database

# Executar com volume
docker run -p 4120:4120 \
  -v ./database:/app/database \
  -e DATABASE_PATH=/app/database/supply-management.json \
  emerchan2025/supra:latest
```

#### Opção 3: Com Docker Compose (completo)
Crie um arquivo `docker-compose.yml`:

```yaml
version: '3.8'
services:
  toner-system:
    image: emerchan2025/supra:latest
    ports:
      - "4120:4120"
    volumes:
      - ./database:/app/database
    environment:
      - DATABASE_PATH=/app/database/supply-management.json
      - NODE_ENV=production
    restart: unless-stopped
```

Execute com:
```bash
docker-compose up -d
```

## 🔧 Configuração

### Variáveis de Ambiente

- `DATABASE_PATH`: Caminho para o arquivo do banco de dados JSON
- `NODE_ENV`: Ambiente de execução (production/development)
- `PORT`: Porta do servidor (padrão: 4120)
- `NEXTAUTH_SECRET`: Chave secreta para autenticação (gerada automaticamente)

### Volumes

- `/app/database`: Diretório para persistir dados do banco JSON

## 📋 Acesso ao Sistema

Após executar o container, acesse:

**URL:** http://localhost:4120

**Login padrão:**
- Usuário: `admin`
- Senha: `admin123`

## 🏗️ Características da Imagem

- **Base:** Node.js 18 Alpine
- **Tamanho:** Otimizada para produção
- **Arquitetura:** Multi-stage build
- **Segurança:** Executa como usuário não-root
- **Banco de Dados:** JSON file-based (persistente via volume)

## 📝 Tags Disponíveis

- `latest`: Versão mais recente
- `v1.0`: Versão estável 1.0

## 🔄 Atualizações

Para atualizar para a versão mais recente:

```bash
docker pull emerchan2025/supra:latest
docker-compose down
docker-compose up -d
```

## 🆘 Suporte

Para problemas ou dúvidas, verifique:
1. Se a porta 4120 está disponível
2. Se o volume está corretamente mapeado
3. Se as variáveis de ambiente estão configuradas

## 📊 Funcionalidades

O sistema inclui:
- ✅ Gestão de suprimentos
- ✅ Controle de impressoras
- ✅ Histórico de movimentações
- ✅ Relatórios detalhados
- ✅ Sistema de notificações
- ✅ Gestão de setores
- ✅ Autenticação segura
- ✅ Interface responsiva