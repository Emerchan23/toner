# 🚀 Sistema de Gestão de Toner - Guia Rápido Zima OS

## ⚡ Início Rápido (3 passos)

### 1️⃣ Preparar Diretórios
```bash
mkdir -p ./data/database ./data/logs
chmod 755 ./data/database ./data/logs
```

### 2️⃣ Executar Sistema
```bash
docker-compose up -d
```

### 3️⃣ Acessar Sistema
- **URL**: http://localhost:4120
- **Login**: admin / admin123

## 📋 Comandos Essenciais

```bash
# Ver status
docker-compose ps

# Ver logs em tempo real
docker-compose logs -f toner-system

# Parar sistema
docker-compose down

# Atualizar sistema
docker-compose pull && docker-compose up -d

# Backup dados
cp -r ./data ./backup-$(date +%Y%m%d)
```

## 🔧 Configuração Zima OS

### Labels Automáticos
- 📱 **Nome**: Sistema de Gestão de Toner
- 🏷️ **Categoria**: Produtividade  
- 🖨️ **Ícone**: Impressora
- 🌐 **URL**: http://localhost:4120

### Recursos Otimizados
- **CPU**: Máx 1.0 core (reservado 0.25)
- **RAM**: Máx 512MB (reservado 128MB)
- **Volumes**: Persistentes para dados e logs

## 🛠️ Solução Rápida de Problemas

### Container não inicia?
```bash
docker-compose logs toner-system
```

### Sem espaço em disco?
```bash
docker system prune -f
```

### Reset completo?
```bash
docker-compose down -v
rm -rf ./data/*
mkdir -p ./data/database ./data/logs
docker-compose up -d
```

## ✅ Funcionalidades Principais
- ✅ Gestão de toners e suprimentos
- ✅ Controle de estoque
- ✅ Relatórios de consumo  
- ✅ Dashboard com estatísticas
- ✅ Sistema de notificações
- ✅ Interface responsiva

## 🔐 Segurança
⚠️ **IMPORTANTE**: Altere a senha padrão após primeiro acesso!

## 📞 Suporte
Problemas? Verifique os logs: `docker-compose logs toner-system`