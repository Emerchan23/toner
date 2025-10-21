# Análise Completa do Sistema de Notificações e Alertas - Sistema de Gestão de Toner

## 1. ANÁLISE DO SISTEMA ATUAL

### 1.1 Componentes Existentes

#### Backend - Serviço de Notificações
- **Arquivo**: `lib/notification-service.ts`
- **Funcionalidades**:
  - Criação automática de notificações baseada em regras de negócio
  - Verificação de spam (evita notificações duplicadas em períodos específicos)
  - Execução programada de verificações (intervalos configuráveis)
  - Suporte a notificações para usuários específicos ou todos os usuários ativos

#### APIs de Notificações
- **Rotas Principais**:
  - `GET /api/notifications` - Listar notificações com paginação
  - `POST /api/notifications` - Criar notificação manual
  - `PUT /api/notifications` - Marcar múltiplas como lidas
  - `DELETE /api/notifications` - Deletar notificações
  - `GET /api/notifications/count` - Contagem de notificações
  - `PUT /api/notifications/[id]` - Atualizar notificação específica
  - `DELETE /api/notifications/[id]` - Deletar notificação específica
  - `POST /api/notifications/check` - Executar verificação manual

#### Frontend - Componente NotificationBell
- **Arquivo**: `components/NotificationBell.tsx`
- **Funcionalidades**:
  - Exibição de contador de notificações não lidas
  - Dropdown com lista de notificações
  - Ações: marcar como lida/não lida, deletar, limpar todas lidas
  - Formatação de datas relativas
  - Categorização visual por tipo de notificação

#### Sistema de Toast/Sonner
- **Componentes**: `components/ui/toast.tsx`, `components/ui/sonner.tsx`
- **Hook**: `hooks/use-toast.ts`
- **Uso**: Mensagens de sucesso/erro em tempo real nas páginas

### 1.2 Tipos de Notificações Implementadas

| Tipo | Descrição | Prioridade | Frequência de Verificação |
|------|-----------|------------|---------------------------|
| `damaged_printer` | Impressoras danificadas ou em manutenção | Alta | 6 horas |
| `high_consumption` | Alto consumo de suprimentos (>80 unidades/30 dias) | Média | 12 horas |
| `low_supply_stock` | Estoque baixo de suprimentos gerais | Média | 6 horas |
| `low_printer_stock` | Estoque baixo de impressoras (≤5 unidades) | Média | 24 horas |
| `low_toner_stock` | Estoque baixo de toners (≤10 unidades) | Média | 24 horas |
| `low_ink_stock` | Estoque baixo de tintas (≤10 unidades) | Média | 24 horas |

### 1.3 Funcionalidades Atuais

#### Pontos Fortes
✅ **Sistema robusto de backend** com verificações automáticas
✅ **Prevenção de spam** com controle de frequência
✅ **Interface intuitiva** com NotificationBell
✅ **Múltiplos canais** (Bell notifications + Toast messages)
✅ **Autenticação integrada** em todas as APIs
✅ **Paginação** para performance
✅ **Categorização visual** por tipo de notificação

#### Limitações Identificadas
❌ **Falta de configurações por usuário** (preferências individuais)
❌ **Sem notificações em tempo real** (WebSocket/SSE)
❌ **Limites fixos** não configuráveis por empresa
❌ **Sem templates personalizáveis** de mensagens
❌ **Falta de histórico/analytics** de notificações
❌ **Sem integração com email/SMS**
❌ **Ausência de notificações críticas** diferenciadas
❌ **Sem agrupamento** de notificações similares

## 2. IDENTIFICAÇÃO DE NECESSIDADES

### 2.1 Análise das Regras de Negócio

#### Eventos Críticos Identificados
1. **Gestão de Estoque**
   - Estoque zerado (crítico)
   - Estoque baixo (aviso)
   - Previsão de esgotamento (planejamento)
   - Suprimentos vencidos/próximos ao vencimento

2. **Manutenção de Equipamentos**
   - Impressoras com falhas críticas
   - Manutenções preventivas vencidas
   - Equipamentos inativos por muito tempo
   - Consumo anormal de suprimentos por impressora

3. **Operações Diárias**
   - Movimentações de estoque grandes
   - Saídas não autorizadas
   - Tentativas de acesso não autorizado
   - Backup de dados

4. **Gestão Administrativa**
   - Relatórios mensais prontos
   - Orçamento de suprimentos excedido
   - Novos usuários cadastrados
   - Alterações em configurações críticas

### 2.2 Tipos de Alertas Necessários

#### Por Urgência
- **Críticos**: Requerem ação imediata (estoque zerado, falhas de sistema)
- **Importantes**: Requerem ação em 24h (estoque baixo, manutenções)
- **Informativos**: Para conhecimento (relatórios, estatísticas)

#### Por Timing
- **Tempo Real**: Falhas críticas, tentativas de acesso
- **Programados**: Relatórios, verificações de estoque
- **Baseados em Eventos**: Movimentações, cadastros

### 2.3 Perfis de Usuários e Notificações

| Perfil | Notificações Relevantes | Prioridade |
|--------|------------------------|------------|
| **Administrador** | Todas as notificações | Configurável |
| **Gerente** | Estoque, relatórios, orçamento | Alta/Média |
| **Operador** | Estoque baixo, manutenções | Média |
| **Técnico** | Manutenções, falhas de equipamentos | Alta |
| **Usuário Final** | Status de solicitações | Baixa |

## 3. PLANO DE IMPLEMENTAÇÃO

### 3.1 Fase 1: Melhorias no Sistema Atual (Semanas 1-2)

#### Prioridade Alta
1. **Configurações por Usuário**
   - Tabela `user_notification_preferences`
   - Interface de configuração no frontend
   - Filtros por tipo e prioridade

2. **Limites Configuráveis**
   - Tabela `notification_thresholds` por empresa
   - Interface administrativa para configuração
   - Aplicação dinâmica nos checks

3. **Notificações Críticas**
   - Novo tipo de prioridade "critical"
   - Estilo visual diferenciado
   - Som/vibração no frontend

#### Implementação Técnica
```sql
-- Novas tabelas necessárias
CREATE TABLE user_notification_preferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  notification_type VARCHAR(50) NOT NULL,
  enabled BOOLEAN DEFAULT true,
  priority_filter VARCHAR(20) DEFAULT 'all',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE notification_thresholds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER NOT NULL,
  threshold_type VARCHAR(50) NOT NULL,
  threshold_value INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES companies(id)
);
```

### 3.2 Fase 2: Funcionalidades Avançadas (Semanas 3-4)

#### Prioridade Média
1. **Templates de Notificação**
   - Sistema de templates personalizáveis
   - Variáveis dinâmicas nas mensagens
   - Suporte a múltiplos idiomas

2. **Agrupamento de Notificações**
   - Agrupar notificações similares
   - Resumos automáticos
   - Redução de ruído

3. **Histórico e Analytics**
   - Tabela de logs de notificações
   - Dashboard de estatísticas
   - Relatórios de efetividade

### 3.3 Fase 3: Integração e Tempo Real (Semanas 5-6)

#### Prioridade Baixa
1. **Notificações em Tempo Real**
   - Implementação de WebSocket/SSE
   - Push notifications no browser
   - Sincronização entre abas

2. **Integração Externa**
   - Email notifications
   - SMS (opcional)
   - Webhooks para sistemas externos

3. **Mobile/PWA**
   - Push notifications nativas
   - Offline support
   - Sincronização automática

### 3.4 Cronograma Detalhado

| Semana | Atividades | Entregáveis |
|--------|------------|-------------|
| 1 | Configurações por usuário, limites configuráveis | Interface de preferências, API de configuração |
| 2 | Notificações críticas, melhorias na UI | Novos estilos visuais, sons de alerta |
| 3 | Templates de notificação, agrupamento | Sistema de templates, agrupamento automático |
| 4 | Histórico e analytics | Dashboard de estatísticas, relatórios |
| 5 | WebSocket/SSE, tempo real | Notificações instantâneas |
| 6 | Integração email, testes finais | Sistema completo, documentação |

## 4. ESPECIFICAÇÕES TÉCNICAS

### 4.1 Arquitetura Proposta

```mermaid
graph TD
    A[Frontend React] --> B[WebSocket Client]
    A --> C[NotificationBell Enhanced]
    A --> D[Toast/Sonner System]
    
    B --> E[WebSocket Server]
    C --> F[Notification API]
    D --> F
    
    E --> G[Notification Service]
    F --> G
    
    G --> H[Database Layer]
    G --> I[Email Service]
    G --> J[SMS Service]
    
    H --> K[(SQLite Database)]
    
    subgraph "Notification Engine"
        G
        L[Scheduler Service]
        M[Template Engine]
        N[Analytics Engine]
    end
    
    L --> G
    M --> G
    N --> H
```

### 4.2 Estrutura de Banco de Dados Expandida

```sql
-- Tabela principal de notificações (existente, com melhorias)
ALTER TABLE notifications ADD COLUMN template_id INTEGER;
ALTER TABLE notifications ADD COLUMN grouped_id INTEGER;
ALTER TABLE notifications ADD COLUMN metadata TEXT; -- JSON

-- Novas tabelas
CREATE TABLE notification_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  title_template TEXT NOT NULL,
  message_template TEXT NOT NULL,
  variables TEXT, -- JSON array of available variables
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notification_groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_key VARCHAR(100) NOT NULL,
  title VARCHAR(200) NOT NULL,
  count INTEGER DEFAULT 1,
  last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notification_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  notification_id INTEGER NOT NULL,
  action VARCHAR(50) NOT NULL, -- 'created', 'read', 'deleted', 'sent_email'
  user_id INTEGER,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  metadata TEXT, -- JSON
  FOREIGN KEY (notification_id) REFERENCES notifications(id)
);
```

### 4.3 APIs Expandidas

#### Novas Rotas Necessárias
```typescript
// Configurações de usuário
GET /api/notifications/preferences
PUT /api/notifications/preferences
POST /api/notifications/preferences/reset

// Templates
GET /api/notifications/templates
POST /api/notifications/templates
PUT /api/notifications/templates/[id]
DELETE /api/notifications/templates/[id]

// Analytics
GET /api/notifications/analytics
GET /api/notifications/analytics/summary

// Configurações de empresa
GET /api/notifications/thresholds
PUT /api/notifications/thresholds

// WebSocket
WS /api/notifications/ws
```

### 4.4 Sistema de Templates

#### Exemplo de Template
```json
{
  "name": "Estoque Baixo Personalizado",
  "type": "low_stock",
  "title_template": "⚠️ Estoque Baixo - {{supply_type}}",
  "message_template": "O estoque de {{supply_name}} está com apenas {{current_stock}} unidades. Limite mínimo: {{min_stock}}. {{#if urgent}}AÇÃO URGENTE NECESSÁRIA!{{/if}}",
  "variables": ["supply_type", "supply_name", "current_stock", "min_stock", "urgent"]
}
```

### 4.5 Performance e Escalabilidade

#### Otimizações Implementadas
1. **Índices de Banco**
   ```sql
   CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
   CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
   CREATE INDEX idx_notification_logs_timestamp ON notification_logs(timestamp DESC);
   ```

2. **Cache de Contadores**
   - Cache em memória para contadores de notificações
   - Invalidação automática em mudanças
   - Redução de queries ao banco

3. **Paginação Inteligente**
   - Cursor-based pagination para melhor performance
   - Lazy loading no frontend
   - Prefetch de próximas páginas

4. **Debounce de Verificações**
   - Evitar verificações simultâneas
   - Queue de processamento
   - Rate limiting por usuário

### 4.6 Configurações por Perfil

#### Configurações Padrão por Tipo de Usuário
```typescript
const DEFAULT_PREFERENCES = {
  admin: {
    all_types: true,
    priority_filter: 'all',
    real_time: true,
    email_notifications: true,
    sound_alerts: true
  },
  manager: {
    types: ['low_stock', 'high_consumption', 'reports'],
    priority_filter: 'medium_high',
    real_time: true,
    email_notifications: true,
    sound_alerts: false
  },
  operator: {
    types: ['low_stock', 'maintenance'],
    priority_filter: 'high',
    real_time: false,
    email_notifications: false,
    sound_alerts: true
  }
}
```

## 5. CONSIDERAÇÕES FINAIS

### 5.1 Benefícios Esperados
- **Redução de 60%** no tempo de resposta a problemas críticos
- **Melhoria de 40%** na gestão proativa de estoque
- **Aumento de 80%** na satisfação do usuário com notificações relevantes
- **Diminuição de 50%** em notificações desnecessárias (spam)

### 5.2 Riscos e Mitigações
- **Risco**: Sobrecarga de notificações
  - **Mitigação**: Sistema de preferências robusto e agrupamento inteligente
- **Risco**: Performance degradada
  - **Mitigação**: Implementação de cache e otimizações de banco
- **Risco**: Complexidade de manutenção
  - **Mitigação**: Documentação completa e testes automatizados

### 5.3 Métricas de Sucesso
- Taxa de abertura de notificações > 70%
- Tempo médio de resposta a alertas críticos < 15 minutos
- Satisfação do usuário > 4.5/5
- Redução de incidentes por falta de estoque > 50%

Este plano fornece uma base sólida para evoluir o sistema atual de notificações em um sistema robusto, configurável e eficiente que atenderá às necessidades específicas da gestão de suprimentos de impressão.