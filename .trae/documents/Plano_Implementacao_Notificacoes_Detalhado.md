# Plano Detalhado de Implementação - Sistema de Notificações e Alertas

## 1. VISÃO GERAL DO PROJETO

### 1.1 Objetivo
Expandir e melhorar o sistema existente de notificações do Sistema de Gestão de Toner, implementando funcionalidades avançadas de personalização, tempo real e analytics para criar uma solução robusta e eficiente.

### 1.2 Escopo do Projeto
- **Melhorias no sistema atual**: Configurações por usuário, limites configuráveis
- **Novas funcionalidades**: Templates, agrupamento, analytics, tempo real
- **Integrações**: Email, WebSocket, mobile notifications
- **Performance**: Otimizações de banco e cache

## 2. FASES DE IMPLEMENTAÇÃO

### 2.1 FASE 1: FUNDAÇÃO E CONFIGURAÇÕES (Semanas 1-2)

#### Semana 1: Configurações por Usuário e Limites Dinâmicos

**Objetivos:**
- Implementar sistema de preferências individuais
- Criar configurações de limites por empresa
- Melhorar a interface de configurações

**Tarefas Técnicas:**

1. **Backend - Estrutura de Dados**
   ```sql
   -- Criar tabelas de configuração
   CREATE TABLE user_notification_preferences (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL,
     notification_type VARCHAR(50) NOT NULL,
     enabled BOOLEAN DEFAULT true,
     priority_filter VARCHAR(20) DEFAULT 'all',
     email_enabled BOOLEAN DEFAULT false,
     sound_enabled BOOLEAN DEFAULT true,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (user_id) REFERENCES users(id)
   );

   CREATE TABLE company_notification_thresholds (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     company_id INTEGER NOT NULL,
     threshold_type VARCHAR(50) NOT NULL,
     threshold_value INTEGER NOT NULL,
     threshold_unit VARCHAR(20) DEFAULT 'units',
     is_active BOOLEAN DEFAULT true,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (company_id) REFERENCES companies(id)
   );
   ```

2. **APIs de Configuração**
   - `GET /api/notifications/preferences` - Buscar preferências do usuário
   - `PUT /api/notifications/preferences` - Atualizar preferências
   - `GET /api/notifications/thresholds` - Buscar limites da empresa
   - `PUT /api/notifications/thresholds` - Atualizar limites (admin only)

3. **Frontend - Interface de Configurações**
   - Página de configurações de notificações
   - Toggles para cada tipo de notificação
   - Sliders para configurar limites
   - Preview de notificações

**Entregáveis:**
- ✅ Tabelas de configuração criadas
- ✅ APIs de preferências funcionais
- ✅ Interface de configuração básica
- ✅ Migração de dados existentes

#### Semana 2: Notificações Críticas e Melhorias na UI

**Objetivos:**
- Implementar sistema de prioridade crítica
- Melhorar a experiência visual das notificações
- Adicionar sons e animações

**Tarefas Técnicas:**

1. **Sistema de Prioridade Crítica**
   ```typescript
   // Expandir tipos de prioridade
   type NotificationPriority = 'low' | 'medium' | 'high' | 'critical'
   
   // Novos checks críticos
   async function checkCriticalStock(): Promise<boolean> {
     // Estoque zerado = crítico
     // Impressoras todas quebradas = crítico
   }
   ```

2. **Melhorias na UI**
   - Animações para notificações críticas
   - Sons diferenciados por prioridade
   - Cores e ícones específicos
   - Badges pulsantes para críticas

3. **NotificationBell Aprimorado**
   - Contador com cores por prioridade
   - Filtros por tipo/prioridade
   - Ações em lote melhoradas
   - Busca dentro das notificações

**Entregáveis:**
- ✅ Sistema de prioridade crítica
- ✅ Interface visual aprimorada
- ✅ Sons e animações implementados
- ✅ Filtros e busca funcionais

### 2.2 FASE 2: FUNCIONALIDADES AVANÇADAS (Semanas 3-4)

#### Semana 3: Sistema de Templates e Agrupamento

**Objetivos:**
- Criar sistema flexível de templates
- Implementar agrupamento inteligente
- Reduzir spam de notificações

**Tarefas Técnicas:**

1. **Sistema de Templates**
   ```sql
   CREATE TABLE notification_templates (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name VARCHAR(100) NOT NULL,
     type VARCHAR(50) NOT NULL,
     title_template TEXT NOT NULL,
     message_template TEXT NOT NULL,
     variables TEXT, -- JSON
     is_default BOOLEAN DEFAULT false,
     company_id INTEGER,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (company_id) REFERENCES companies(id)
   );
   ```

2. **Engine de Templates**
   ```typescript
   class TemplateEngine {
     render(template: string, variables: Record<string, any>): string
     validateTemplate(template: string): boolean
     getAvailableVariables(type: string): string[]
   }
   ```

3. **Sistema de Agrupamento**
   ```sql
   CREATE TABLE notification_groups (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     group_key VARCHAR(100) NOT NULL,
     title VARCHAR(200) NOT NULL,
     notification_count INTEGER DEFAULT 1,
     last_notification_id INTEGER,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
   );
   ```

**Entregáveis:**
- ✅ Sistema de templates funcionais
- ✅ Interface de criação de templates
- ✅ Agrupamento automático implementado
- ✅ Redução significativa de spam

#### Semana 4: Analytics e Histórico

**Objetivos:**
- Implementar sistema de logs detalhado
- Criar dashboard de analytics
- Gerar relatórios de efetividade

**Tarefas Técnicas:**

1. **Sistema de Logs**
   ```sql
   CREATE TABLE notification_analytics (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     notification_id INTEGER,
     user_id INTEGER,
     action VARCHAR(50) NOT NULL,
     timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
     response_time INTEGER, -- em segundos
     metadata TEXT, -- JSON
     FOREIGN KEY (notification_id) REFERENCES notifications(id),
     FOREIGN KEY (user_id) REFERENCES users(id)
   );
   ```

2. **Dashboard de Analytics**
   - Gráficos de notificações por tipo/período
   - Taxa de abertura e resposta
   - Tempo médio de resposta
   - Efetividade por usuário/setor

3. **Relatórios Automáticos**
   - Relatório semanal de notificações
   - Identificação de padrões
   - Sugestões de otimização

**Entregáveis:**
- ✅ Sistema de logs completo
- ✅ Dashboard de analytics funcional
- ✅ Relatórios automáticos configurados
- ✅ Métricas de performance disponíveis

### 2.3 FASE 3: TEMPO REAL E INTEGRAÇÕES (Semanas 5-6)

#### Semana 5: WebSocket e Notificações em Tempo Real

**Objetivos:**
- Implementar comunicação em tempo real
- Sincronizar notificações entre dispositivos
- Melhorar responsividade do sistema

**Tarefas Técnicas:**

1. **WebSocket Server**
   ```typescript
   // lib/websocket-server.ts
   class NotificationWebSocket {
     broadcast(notification: Notification): void
     sendToUser(userId: number, notification: Notification): void
     handleConnection(socket: WebSocket, userId: number): void
   }
   ```

2. **Cliente WebSocket**
   ```typescript
   // hooks/use-websocket-notifications.ts
   export function useWebSocketNotifications() {
     const [isConnected, setIsConnected] = useState(false)
     const [notifications, setNotifications] = useState<Notification[]>([])
     
     // Auto-reconnect, heartbeat, etc.
   }
   ```

3. **Sincronização Multi-Tab**
   - Broadcast Channel API
   - Sincronização de estado
   - Prevenção de duplicatas

**Entregáveis:**
- ✅ WebSocket server implementado
- ✅ Cliente tempo real funcional
- ✅ Sincronização multi-dispositivo
- ✅ Fallback para polling

#### Semana 6: Integração Email e Finalização

**Objetivos:**
- Implementar notificações por email
- Configurar templates de email
- Testes finais e documentação

**Tarefas Técnicas:**

1. **Sistema de Email**
   ```typescript
   // lib/email-service.ts
   class EmailNotificationService {
     sendNotification(user: User, notification: Notification): Promise<void>
     sendDigest(user: User, notifications: Notification[]): Promise<void>
     validateEmailTemplate(template: string): boolean
   }
   ```

2. **Templates de Email**
   - HTML responsivo
   - Personalização por empresa
   - Unsubscribe automático
   - Tracking de abertura

3. **Configurações de Email**
   - SMTP configurável
   - Frequência de envio
   - Digest diário/semanal
   - Opt-out granular

**Entregáveis:**
- ✅ Sistema de email completo
- ✅ Templates responsivos
- ✅ Configurações flexíveis
- ✅ Documentação completa

## 3. ESPECIFICAÇÕES TÉCNICAS DETALHADAS

### 3.1 Arquitetura de Componentes

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[NotificationBell Enhanced]
        B[Settings Page]
        C[Analytics Dashboard]
        D[WebSocket Client]
    end
    
    subgraph "API Layer"
        E[Notification APIs]
        F[Preferences APIs]
        G[Analytics APIs]
        H[WebSocket Handler]
    end
    
    subgraph "Service Layer"
        I[NotificationService]
        J[TemplateEngine]
        K[AnalyticsService]
        L[EmailService]
        M[WebSocketService]
    end
    
    subgraph "Data Layer"
        N[(SQLite Database)]
        O[Cache Layer]
        P[File Storage]
    end
    
    A --> E
    B --> F
    C --> G
    D --> H
    
    E --> I
    F --> I
    G --> K
    H --> M
    
    I --> J
    I --> L
    I --> N
    K --> N
    M --> N
    
    J --> P
    L --> P
    I --> O
```

### 3.2 Estrutura de Dados Completa

#### Tabelas Principais
```sql
-- Notificações (existente, com melhorias)
ALTER TABLE notifications ADD COLUMN template_id INTEGER;
ALTER TABLE notifications ADD COLUMN group_id INTEGER;
ALTER TABLE notifications ADD COLUMN metadata TEXT;
ALTER TABLE notifications ADD COLUMN expires_at DATETIME;

-- Preferências de usuário
CREATE TABLE user_notification_preferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  notification_type VARCHAR(50) NOT NULL,
  enabled BOOLEAN DEFAULT true,
  priority_filter VARCHAR(20) DEFAULT 'all',
  email_enabled BOOLEAN DEFAULT false,
  email_frequency VARCHAR(20) DEFAULT 'immediate',
  sound_enabled BOOLEAN DEFAULT true,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, notification_type),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Limites por empresa
CREATE TABLE company_notification_thresholds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER NOT NULL,
  threshold_type VARCHAR(50) NOT NULL,
  threshold_value INTEGER NOT NULL,
  threshold_unit VARCHAR(20) DEFAULT 'units',
  is_active BOOLEAN DEFAULT true,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(company_id, threshold_type),
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

-- Templates de notificação
CREATE TABLE notification_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  title_template TEXT NOT NULL,
  message_template TEXT NOT NULL,
  email_template TEXT,
  variables TEXT, -- JSON array
  is_default BOOLEAN DEFAULT false,
  company_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

-- Agrupamento de notificações
CREATE TABLE notification_groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_key VARCHAR(100) NOT NULL,
  title VARCHAR(200) NOT NULL,
  notification_count INTEGER DEFAULT 1,
  last_notification_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (last_notification_id) REFERENCES notifications(id)
);

-- Analytics e logs
CREATE TABLE notification_analytics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  notification_id INTEGER,
  user_id INTEGER,
  action VARCHAR(50) NOT NULL, -- 'created', 'viewed', 'clicked', 'dismissed', 'email_sent', 'email_opened'
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  response_time INTEGER, -- segundos até a ação
  device_type VARCHAR(20), -- 'desktop', 'mobile', 'email'
  metadata TEXT, -- JSON
  FOREIGN KEY (notification_id) REFERENCES notifications(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Configurações de email
CREATE TABLE email_notification_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  notification_id INTEGER NOT NULL,
  email_type VARCHAR(20) DEFAULT 'immediate', -- 'immediate', 'digest'
  scheduled_for DATETIME NOT NULL,
  sent_at DATETIME,
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'sent', 'failed'
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (notification_id) REFERENCES notifications(id)
);
```

#### Índices para Performance
```sql
-- Índices principais
CREATE INDEX idx_notifications_user_read_created ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_notifications_type_priority ON notifications(type, priority);
CREATE INDEX idx_notifications_expires_at ON notifications(expires_at);

CREATE INDEX idx_user_preferences_user_type ON user_notification_preferences(user_id, notification_type);
CREATE INDEX idx_company_thresholds_company_type ON company_notification_thresholds(company_id, threshold_type);

CREATE INDEX idx_analytics_notification_action ON notification_analytics(notification_id, action);
CREATE INDEX idx_analytics_user_timestamp ON notification_analytics(user_id, timestamp DESC);
CREATE INDEX idx_analytics_timestamp_action ON notification_analytics(timestamp DESC, action);

CREATE INDEX idx_email_queue_scheduled ON email_notification_queue(scheduled_for, status);
CREATE INDEX idx_email_queue_user_status ON email_notification_queue(user_id, status);
```

### 3.3 APIs Detalhadas

#### Configurações de Usuário
```typescript
// GET /api/notifications/preferences
interface UserPreferencesResponse {
  preferences: {
    notification_type: string
    enabled: boolean
    priority_filter: 'all' | 'high' | 'medium_high'
    email_enabled: boolean
    email_frequency: 'immediate' | 'hourly' | 'daily' | 'weekly'
    sound_enabled: boolean
  }[]
  defaults: Record<string, any>
}

// PUT /api/notifications/preferences
interface UpdatePreferencesRequest {
  preferences: {
    notification_type: string
    enabled?: boolean
    priority_filter?: string
    email_enabled?: boolean
    email_frequency?: string
    sound_enabled?: boolean
  }[]
}
```

#### Templates
```typescript
// GET /api/notifications/templates
interface TemplatesResponse {
  templates: NotificationTemplate[]
  variables: Record<string, string[]> // por tipo
}

// POST /api/notifications/templates
interface CreateTemplateRequest {
  name: string
  type: string
  title_template: string
  message_template: string
  email_template?: string
  variables: string[]
}
```

#### Analytics
```typescript
// GET /api/notifications/analytics
interface AnalyticsResponse {
  summary: {
    total_notifications: number
    total_users: number
    avg_response_time: number
    open_rate: number
  }
  by_type: {
    type: string
    count: number
    open_rate: number
    avg_response_time: number
  }[]
  by_period: {
    date: string
    count: number
    opened: number
  }[]
  top_users: {
    user_id: number
    user_name: string
    notification_count: number
    avg_response_time: number
  }[]
}
```

### 3.4 WebSocket Protocol

```typescript
// Mensagens do servidor para cliente
interface WebSocketMessage {
  type: 'notification' | 'count_update' | 'bulk_update' | 'heartbeat'
  data: any
  timestamp: string
}

// Notificação em tempo real
interface RealtimeNotification extends WebSocketMessage {
  type: 'notification'
  data: {
    notification: Notification
    action: 'created' | 'updated' | 'deleted'
  }
}

// Atualização de contador
interface CountUpdate extends WebSocketMessage {
  type: 'count_update'
  data: {
    unread: number
    total: number
  }
}

// Cliente para servidor
interface ClientMessage {
  type: 'subscribe' | 'unsubscribe' | 'heartbeat'
  data?: any
}
```

## 4. TESTES E QUALIDADE

### 4.1 Estratégia de Testes

#### Testes Unitários
- Cobertura mínima de 80%
- Testes para todas as funções críticas
- Mocks para dependências externas

#### Testes de Integração
- APIs de notificação
- WebSocket connections
- Email delivery
- Database operations

#### Testes E2E
- Fluxo completo de notificação
- Configurações de usuário
- Dashboard de analytics
- Notificações em tempo real

### 4.2 Performance Benchmarks

#### Métricas Alvo
- **Tempo de resposta API**: < 200ms (95th percentile)
- **WebSocket latency**: < 50ms
- **Email delivery**: < 30 segundos
- **Database queries**: < 100ms
- **Memory usage**: < 512MB (servidor)

#### Load Testing
- 1000 usuários simultâneos
- 10000 notificações/hora
- 100 WebSocket connections
- Stress test de 24 horas

## 5. DEPLOYMENT E MONITORAMENTO

### 5.1 Estratégia de Deploy

#### Rollout Gradual
1. **Fase Alpha**: 10% dos usuários (admin/beta testers)
2. **Fase Beta**: 50% dos usuários (por setor)
3. **Fase Production**: 100% dos usuários

#### Feature Flags
```typescript
const FEATURE_FLAGS = {
  WEBSOCKET_NOTIFICATIONS: true,
  EMAIL_NOTIFICATIONS: false,
  ADVANCED_ANALYTICS: true,
  NOTIFICATION_GROUPING: true
}
```

### 5.2 Monitoramento

#### Métricas de Sistema
- CPU/Memory usage
- Database performance
- WebSocket connections
- Email queue status

#### Métricas de Negócio
- Taxa de abertura de notificações
- Tempo médio de resposta
- Satisfação do usuário
- Redução de incidentes

#### Alertas
- Sistema de notificação down
- Performance degradada
- Email queue bloqueada
- Erro rate > 5%

## 6. DOCUMENTAÇÃO E TREINAMENTO

### 6.1 Documentação Técnica
- API documentation (OpenAPI/Swagger)
- Database schema documentation
- WebSocket protocol specification
- Deployment guide

### 6.2 Documentação de Usuário
- Manual de configurações
- Guia de uso das notificações
- FAQ e troubleshooting
- Video tutorials

### 6.3 Treinamento
- Sessões de treinamento para admins
- Webinars para usuários finais
- Documentação de migração
- Suporte pós-implementação

## 7. CRONOGRAMA FINAL E MARCOS

| Marco | Data | Entregáveis | Critérios de Aceitação |
|-------|------|-------------|------------------------|
| **M1** | Semana 2 | Configurações básicas | ✅ Preferências funcionais<br>✅ Limites configuráveis<br>✅ UI melhorada |
| **M2** | Semana 4 | Funcionalidades avançadas | ✅ Templates funcionais<br>✅ Agrupamento ativo<br>✅ Analytics básico |
| **M3** | Semana 6 | Sistema completo | ✅ Tempo real funcional<br>✅ Email integrado<br>✅ Testes passando |
| **M4** | Semana 8 | Deploy e estabilização | ✅ Deploy em produção<br>✅ Monitoramento ativo<br>✅ Documentação completa |

Este plano detalhado fornece uma roadmap clara e executável para transformar o sistema atual de notificações em uma solução robusta, escalável e centrada no usuário.