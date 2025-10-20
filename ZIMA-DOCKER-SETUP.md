# 🐳 Docker Compose - Zima OS Setup

## 📦 Configuração Otimizada para Zima OS

Este arquivo `docker-compose.yml` foi especialmente configurado para funcionar perfeitamente no **Zima OS**.

### 🎯 Características Principais

- **Imagem**: `emerchan2025/supra:latest` (Docker Hub)
- **Container**: `sistema-toner-zima`
- **Porta**: `4120`
- **Volumes**: Persistentes com bind mounts
- **Recursos**: Limitados e otimizados
- **Labels**: Integração nativa com Zima OS

### 🚀 Como Usar

#### 1. Preparação (Obrigatório)
```bash
# Criar estrutura de diretórios
mkdir -p ./data/database
mkdir -p ./data/logs

# Definir permissões
chmod 755 ./data/database
chmod 755 ./data/logs
```

#### 2. Executar Sistema
```bash
# Iniciar em background
docker-compose up -d

# Verificar status
docker-compose ps

# Acompanhar logs
docker-compose logs -f toner-system
```

#### 3. Acessar Sistema
- **URL**: http://localhost:4120
- **Usuário**: admin
- **Senha**: admin123

### 🔧 Configurações Específicas

#### Labels Zima OS
```yaml
labels:
  - "com.zima.app.name=Sistema de Gestão de Toner"
  - "com.zima.app.description=Sistema completo para gerenciamento de suprimentos de impressora"
  - "com.zima.app.version=1.0"
  - "com.zima.app.category=productivity"
  - "com.zima.app.icon=🖨️"
  - "com.zima.app.url=http://localhost:4120"
```

#### Limites de Recursos
```yaml
deploy:
  resources:
    limits:
      cpus: '1.0'        # Máximo 1 CPU core
      memory: 512M       # Máximo 512MB RAM
    reservations:
      cpus: '0.25'       # Reservado 0.25 CPU core
      memory: 128M       # Reservado 128MB RAM
```

#### Volumes Persistentes
```yaml
volumes:
  toner-database:
    driver: local
    driver_opts:
      type: none
      o: bind
      device: ./data/database    # Banco de dados

  toner-logs:
    driver: local
    driver_opts:
      type: none
      o: bind
      device: ./data/logs        # Logs da aplicação
```

### 🌐 Rede Personalizada
```yaml
networks:
  default:
    name: toner-network
    driver: bridge
    ipam:
      config:
        - subnet: 172.20.0.0/16
```

### 🏥 Health Check
- **Teste**: `wget --spider http://localhost:4120/api/health`
- **Intervalo**: 30 segundos
- **Timeout**: 10 segundos
- **Tentativas**: 3
- **Período inicial**: 40 segundos

### 🔄 Comandos Úteis

```bash
# Parar sistema
docker-compose down

# Atualizar imagem
docker-compose pull

# Reiniciar serviço
docker-compose restart toner-system

# Ver logs específicos
docker-compose logs toner-system

# Executar comando no container
docker-compose exec toner-system sh

# Backup do banco
docker-compose exec toner-system cp /app/database/supply-management.json /app/database/backup.json
```

### 🔐 Variáveis de Ambiente

```yaml
environment:
  - NODE_ENV=production
  - PORT=4120
  - TZ=America/Sao_Paulo
  - DATABASE_PATH=/app/database/supply-management.json
  - NEXTAUTH_URL=http://localhost:4120
  - NEXTAUTH_SECRET=your-secret-key-here-change-this  # ⚠️ ALTERE ESTE VALOR!
```

### 📱 Integração Zima OS

Após executar o `docker-compose up -d`, o sistema aparecerá automaticamente no dashboard do Zima OS com:

- **Nome**: Sistema de Gestão de Toner
- **Ícone**: 🖨️
- **Categoria**: Produtividade
- **URL**: http://localhost:4120

### 🛠️ Solução de Problemas

#### Container não inicia
```bash
# Verificar logs
docker-compose logs toner-system

# Verificar recursos do sistema
docker system df

# Limpar recursos não utilizados
docker system prune -f
```

#### Problemas de volume
```bash
# Verificar permissões
ls -la ./data/

# Corrigir permissões se necessário
sudo chown -R $USER:$USER ./data/
```

#### Reset completo
```bash
# ⚠️ CUIDADO: Remove todos os dados!
docker-compose down -v
rm -rf ./data/*
mkdir -p ./data/database ./data/logs
docker-compose up -d
```

### 📊 Monitoramento

```bash
# Status dos containers
docker-compose ps

# Uso de recursos
docker stats sistema-toner-zima

# Health check manual
docker-compose exec toner-system wget --spider http://localhost:4120/api/health
```

### 🔄 Atualizações

```bash
# Parar sistema
docker-compose down

# Fazer backup (recomendado)
cp -r ./data ./backup-$(date +%Y%m%d)

# Atualizar imagem
docker-compose pull

# Iniciar com nova versão
docker-compose up -d
```

### ✅ Checklist de Instalação

- [ ] Diretórios `./data/database` e `./data/logs` criados
- [ ] Permissões definidas (755)
- [ ] `NEXTAUTH_SECRET` alterado no docker-compose.yml
- [ ] Sistema executado com `docker-compose up -d`
- [ ] Acesso testado em http://localhost:4120
- [ ] Login realizado com admin/admin123
- [ ] Senha padrão alterada

### 📞 Suporte

Para problemas ou dúvidas:
1. Verifique os logs: `docker-compose logs toner-system`
2. Consulte a documentação completa
3. Verifique se todos os pré-requisitos foram atendidos