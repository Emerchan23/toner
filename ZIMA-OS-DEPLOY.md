# 🖨️ Sistema de Gestão de Toner - Deploy no Zima OS

## 📋 Pré-requisitos no Zima OS

1. **Docker e Docker Compose** instalados
2. **Diretório do banco de dados** criado: `/media/ZimaOS-HD/gestao-database/SupraToner`

## 🚀 Instruções de Deploy

### 1. Preparar o Ambiente no Zima OS

```bash
# Criar o diretório do banco de dados (se não existir)
sudo mkdir -p /media/ZimaOS-HD/gestao-database/SupraToner

# Definir permissões corretas
sudo chmod 777 /media/ZimaOS-HD/gestao-database/SupraToner
```

### 2. Transferir Arquivos

Transfira os seguintes arquivos para o Zima OS:
- `docker-compose.yml`
- `ZIMA-OS-SETUP.md` (opcional)

### 3. Executar no Zima OS

```bash
# Navegar para o diretório do projeto
cd /caminho/para/o/projeto

# Iniciar o sistema
docker-compose up -d

# Verificar se está funcionando
docker-compose logs -f toner-system
```

### 4. Verificar Funcionamento

1. **Acesse o sistema**: `http://IP_DO_ZIMA_OS:4120`
2. **Login padrão**:
   - Usuário: `admin`
   - Senha: `admin123`

### 5. Comandos Úteis

```bash
# Ver logs em tempo real
docker-compose logs -f toner-system

# Parar o sistema
docker-compose down

# Reiniciar o sistema
docker-compose restart

# Ver status dos containers
docker-compose ps

# Verificar o banco de dados
docker exec sistema-toner-zima cat /app/database/supply-management.json
```

## 🔧 Configuração Atual

- **Imagem Docker**: `emerchan2025/supra:latest`
- **Porta**: `4120`
- **Banco de dados**: `/media/ZimaOS-HD/gestao-database/SupraToner`
- **Usuário do container**: `root` (para evitar problemas de permissão)

## ⚠️ Importante

- O diretório `/media/ZimaOS-HD/gestao-database/SupraToner` deve existir no Zima OS
- O sistema criará automaticamente o arquivo `supply-management.json` no primeiro acesso
- Certifique-se de que o Zima OS tem acesso à internet para baixar a imagem Docker

## 🐛 Solução de Problemas

### Erro de Permissão
```bash
sudo chmod -R 777 /media/ZimaOS-HD/gestao-database/SupraToner
```

### Container não inicia
```bash
docker-compose logs toner-system
```

### Verificar conectividade
```bash
curl http://localhost:4120/api/health
```