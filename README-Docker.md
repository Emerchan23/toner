# Sistema de Gestão de Toner - Docker

Este documento explica como executar o Sistema de Gestão de Toner usando Docker.

## Pré-requisitos

- Docker instalado
- Docker Compose instalado

## Estrutura de Pastas

```
Gestão Toner/
├── Sistema Toner/          # Código da aplicação
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── ...
└── banco de dados/         # Banco de dados SQLite (VOLUME EXTERNO)
    └── supply-management.json
```

**IMPORTANTE**: A pasta `banco de dados` deve estar FORA da pasta `Sistema Toner` e será mapeada como volume externo no Docker.

## Como Executar

1. **Navegue até a pasta do sistema:**
   ```bash
   cd "Sistema Toner"
   ```

2. **Execute o sistema com Docker Compose:**
   ```bash
   docker-compose up --build
   ```

3. **Acesse a aplicação:**
   - URL: http://localhost:4120
   - Porta: 4120

## Configurações

### Variáveis de Ambiente

O arquivo `.env.docker` contém as configurações para o ambiente Docker:

- `PORT=4120` - Porta da aplicação
- `NEXTAUTH_SECRET` - Chave secreta gerada automaticamente
- `DATABASE_PATH=/app/database/supply-management.json` - Caminho do banco no container
- `NEXTAUTH_URL=http://localhost:4120` - URL da aplicação

### Volume do Banco de Dados

O banco de dados SQLite está configurado como volume externo:

```yaml
volumes:
  - "../banco de dados:/app/database"
```

Isso garante que:
- Os dados persistem mesmo quando o container é removido
- O banco de dados fica FORA do container Docker
- Múltiplas instâncias podem compartilhar o mesmo banco

## Comandos Úteis

### Parar o sistema:
```bash
docker-compose down
```

### Reconstruir e executar:
```bash
docker-compose up --build
```

### Ver logs:
```bash
docker-compose logs -f
```

### Executar em background:
```bash
docker-compose up -d
```

## Troubleshooting

### Problema: "Permission denied" no banco de dados
- Verifique se a pasta `banco de dados` existe fora da pasta `Sistema Toner`
- Certifique-se de que o Docker tem permissão para acessar a pasta

### Problema: Porta 4120 já está em uso
- Pare outros serviços que usam a porta 4120
- Ou altere a porta no `docker-compose.yml`

### Problema: Container não inicia
- Verifique os logs: `docker-compose logs`
- Certifique-se de que todas as dependências estão instaladas

## Estrutura do Container

- **Imagem base**: Node.js 18 Alpine
- **Porta exposta**: 4120
- **Usuário**: nextjs (não-root)
- **Diretório de trabalho**: /app
- **Volume mapeado**: ../banco de dados → /app/database

## Segurança

- Container executa com usuário não-root
- Secret key gerada automaticamente
- Banco de dados em volume externo (não fica no container)
- Variáveis de ambiente configuradas adequadamente