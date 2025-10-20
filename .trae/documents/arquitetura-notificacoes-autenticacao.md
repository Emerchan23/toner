# Arquitetura Técnica - Sistema de Notificações e Autenticação

## 1. Architecture design

```mermaid
graph TD
  A[User Browser] --> B[React Frontend Application]
  B --> C[Next.js API Routes]
  C --> D[SQLite Database - External]
  C --> E[Authentication Middleware]
  C --> F[Notification Service]

  subgraph "Frontend Layer"
    B
    G[Login Component]
    H[Notification Bell Component]
    I[User Management Component]
  end

  subgraph "Backend Layer"
    C
    E
    F
    J[Session Management]
  end

  subgraph "Data Layer - External SQLite"
    D
    K[(users table)]
    L[(notifications table)]
    M[(user_settings table)]
    N[(notification_settings table)]
  end
```

## 2. Technology Description
- Frontend: React@18 + Next.js@14 + tailwindcss@3 + lucide-react
- Backend: Next.js API Routes + bcryptjs + jsonwebtoken
- Database: SQLite (external - pasta "banco de dados")
- Authentication: JWT + HTTP-only cookies
- Notifications: Server-sent events (SSE) + React Context

## 3. Route definitions
| Route | Purpose |
|-------|---------|
| /login | Página de autenticação de usuários |
| /dashboard | Dashboard principal com notificações no header |
| /configuracoes | Gerenciamento de usuários e configurações de notificações |
| /api/auth/login | Endpoint de autenticação |
| /api/auth/logout | Endpoint para logout |
| /api/users | CRUD de usuários (apenas admin) |
| /api/notifications | Gerenciamento de notificações |
| /api/notifications/stream | Server-sent events para notificações em tempo real |

## 4. API definitions

### 4.1 Core API

**Autenticação de usuários**
```
POST /api/auth/login
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| username | string | true | Nome de usuário ou email |
| password | string | true | Senha do usuário |
| remember | boolean | false | Manter login ativo |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| success | boolean | Status da autenticação |
| user | object | Dados do usuário autenticado |
| message | string | Mensagem de erro/sucesso |

**Gerenciamento de notificações**
```
GET /api/notifications
```

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| notifications | array | Lista de notificações do usuário |
| unreadCount | number | Quantidade de notificações não lidas |

**Criar usuário (Admin apenas)**
```
POST /api/users
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| username | string | true | Nome de usuário único |
| email | string | true | Email do usuário |
| password | string | true | Senha inicial |
| role | string | true | Papel do usuário (admin/user) |

## 5. Server architecture diagram

```mermaid
graph TD
  A[Client Request] --> B[Next.js Middleware]
  B --> C[Authentication Check]
  C --> D[API Route Handler]
  D --> E[Business Logic Layer]
  E --> F[Database Access Layer]
  F --> G[(External SQLite DB)]

  subgraph Server
    B
    C
    D
    E
    F
    H[Notification Generator]
    I[Session Manager]
  end

  H --> J[Real-time Notifications]
  J --> A
```

## 6. Data model

### 6.1 Data model definition

```mermaid
erDiagram
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ USER_SETTINGS : has
  NOTIFICATION_SETTINGS ||--o{ NOTIFICATIONS : generates

  USERS {
    int id PK
    string username UK
    string email UK
    string password_hash
    string role
    boolean active
    datetime created_at
    datetime updated_at
  }

  NOTIFICATIONS {
    int id PK
    int user_id FK
    string type
    string title
    string message
    string priority
    boolean is_read
    datetime created_at
    json metadata
  }

  USER_SETTINGS {
    int id PK
    int user_id FK
    string setting_key
    string setting_value
    datetime updated_at
  }

  NOTIFICATION_SETTINGS {
    int id PK
    string notification_type
    int threshold_value
    boolean is_active
    string check_frequency
    datetime updated_at
  }
```

### 6.2 Data Definition Language

**Tabela de Usuários (users)**
```sql
-- create table
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('admin', 'user')),
    active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- create index
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(active);

-- init data (admin padrão)
INSERT INTO users (username, email, password_hash, role) 
VALUES ('admin', 'admin@sistema.local', '$2a$10$hash_da_senha_admin', 'admin');
```

**Tabela de Notificações (notifications)**
```sql
-- create table
CREATE TABLE notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    is_read BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    metadata TEXT, -- JSON string para dados extras
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- create index
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
```

**Tabela de Configurações de Usuário (user_settings)**
```sql
-- create table
CREATE TABLE user_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, setting_key)
);

-- create index
CREATE INDEX idx_user_settings_user_id ON user_settings(user_id);
CREATE INDEX idx_user_settings_key ON user_settings(setting_key);
```

**Tabela de Configurações de Notificações (notification_settings)**
```sql
-- create table
CREATE TABLE notification_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    notification_type VARCHAR(50) UNIQUE NOT NULL,
    threshold_value INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT 1,
    check_frequency VARCHAR(20) DEFAULT 'hourly',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- create index
CREATE INDEX idx_notification_settings_type ON notification_settings(notification_type);
CREATE INDEX idx_notification_settings_active ON notification_settings(is_active);

-- init data (configurações padrão)
INSERT INTO notification_settings (notification_type, threshold_value, is_active, check_frequency) VALUES
('damaged_printers', 1, 1, 'realtime'),
('high_consumption', 80, 1, 'daily'),
('low_printer_stock', 5, 1, 'hourly'),
('low_toner_stock', 10, 1, 'hourly'),
('low_ink_stock', 10, 1, 'hourly');
```