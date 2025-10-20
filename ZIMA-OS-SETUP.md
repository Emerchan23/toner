# 🖨️ Sistema de Gestão de Toner - Deploy no Zima OS

## 📋 Pré-requisitos no Zima OS

1. **Docker e Docker Compose** instalados
2. **Diretório do banco de dados** criado: `/media/ZimaOS-HD/gestao-database/SupraToner`

## 🚀 Instalação Rápida

### 1. Preparação do Ambiente

```bash
# Criar diretórios necessários
mkdir -p ./data/database
mkdir -p ./data/logs

# Definir permissões adequadas
chmod 755 ./data/database
chmod 755 ./data/logs
```

### 2. Configuração do Docker Compose

O arquivo `docker-compose.yml` já está otimizado para Zima OS com as seguintes características:

- **Imagem**: `emerchan2025/supra:latest` (Docker Hub)
- **Porta**: 4120
- **Volumes persistentes**: Dados e logs
- **Recursos limitados**: CPU e memória otimizados
- **Labels Zima OS**: Para melhor integração

### 3. Executar o Sistema

```bash
# Iniciar o sistema
docker-compose up -d

# Verificar status
docker-compose ps

# Ver logs
docker-compose logs -f toner-system
```

## 🔧 Configurações Específicas do Zima OS

### Labels de Integração
O sistema inclui labels específicos para o Zima OS:
- Nome: Sistema de Gestão de Toner
- Categoria: Produtividade
- Ícone: 🖨️
- URL: http://localhost:4120

### Limites de Recursos
- **CPU**: Máximo 1.0 core, reservado 0.25 core
- **Memória**: Máximo 512MB, reservado 128MB

### Volumes Persistentes
- `toner-database`: Armazena o banco de dados SQLite
- `toner-logs`: Armazena logs da aplicação

## 🌐 Acesso ao Sistema

- **URL**: http://localhost:4120
- **Usuário padrão**: admin
- **Senha padrão**: admin123

## 📊 Monitoramento

### Health Check
O sistema inclui verificação de saúde automática:
- Intervalo: 30 segundos
- Timeout: 10 segundos
- Tentativas: 3
- Período inicial: 40 segundos

### Comandos Úteis

```bash
# Verificar saúde do container
docker-compose exec toner-system wget --spider http://localhost:4120/api/health

# Backup do banco de dados
docker-compose exec toner-system cp /app/database/supply-management.json /app/database/backup-$(date +%Y%m%d).json

# Reiniciar apenas o serviço
docker-compose restart toner-system

# Atualizar para nova versão
docker-compose pull
docker-compose up -d
```

## 🔄 Atualizações

### Atualização Automática
```bash
# Parar o serviço
docker-compose down

# Baixar nova versão
docker-compose pull

# Iniciar com nova versão
docker-compose up -d
```

### Backup Antes da Atualização
```bash
# Backup completo dos dados
cp -r ./data ./backup-$(date +%Y%m%d)
```

## 🛠️ Solução de Problemas

### Container não inicia
```bash
# Verificar logs
docker-compose logs toner-system

# Verificar recursos disponíveis
docker system df
```

### Problemas de permissão
```bash
# Corrigir permissões dos volumes
sudo chown -R 1000:1000 ./data
```

### Reset completo
```bash
# Parar e remover containers
docker-compose down -v

# Limpar dados (CUIDADO: Remove todos os dados!)
rm -rf ./data/*

# Recriar estrutura
mkdir -p ./data/database ./data/logs

# Reiniciar
docker-compose up -d
```

## 📱 Integração com Zima OS

### Adição ao Dashboard
1. Acesse o painel do Zima OS
2. Vá para "Apps" ou "Aplicações"
3. O sistema deve aparecer automaticamente com:
   - Nome: Sistema de Gestão de Toner
   - Ícone: 🖨️
   - Categoria: Produtividade

### Configuração de Proxy Reverso (Opcional)
Se você usar Traefik ou outro proxy reverso no Zima OS:

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.toner.rule=Host(`toner.local`)"
  - "traefik.http.services.toner.loadbalancer.server.port=4120"
```

## 🔐 Segurança

### Variáveis de Ambiente Importantes
- `NEXTAUTH_SECRET`: Altere para um valor único e seguro
- `NEXTAUTH_URL`: Configure para seu domínio se usar proxy reverso

### Recomendações
1. Altere a senha padrão do admin após primeiro acesso
2. Configure backup automático dos dados
3. Monitore os logs regularmente
4. Mantenha a imagem Docker atualizada

## 📞 Suporte

Para suporte técnico:
- Verifique os logs: `docker-compose logs toner-system`
- Consulte a documentação do projeto
- Reporte problemas no repositório GitHub

## 🎯 Funcionalidades Principais

- ✅ Gestão de suprimentos de impressora
- ✅ Controle de estoque de toners
- ✅ Relatórios de consumo
- ✅ Gestão de impressoras e setores
- ✅ Sistema de notificações
- ✅ Dashboard com estatísticas
- ✅ Interface responsiva
- ✅ Autenticação segura