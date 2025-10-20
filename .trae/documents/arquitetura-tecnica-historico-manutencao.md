# Arquitetura Técnica - Sistema de Histórico de Manutenção

## 1. Design da Arquitetura

```mermaid
graph TD
    A[Navegador do Usuário] --> B[Aplicação Frontend React]
    B --> C[Next.js API Routes]
    C --> D[SQLite Database]

    subgraph "Camada Frontend"
        B
    end

    subgraph "Camada Backend"
        C
    end

    subgraph "Camada de Dados (Volume Externo)"
        D[SQLite Database - pasta 'banco de dados']
    end
```

## 2. Descrição das Tecnologias

- Frontend: React@18 + tailwindcss@3 + Next.js@14
- Backend: Next.js API Routes
- Database: SQLite (localizado na pasta externa "banco de dados")
- Formatação: Biblioteca de máscara de moeda brasileira
- Componentes UI: shadcn/ui para consistência visual

## 3. Definições de Rotas

| Rota | Propósito |
|------|-----------|
| /impressoras | Página principal de impressoras com acesso ao histórico de manutenção |
| /impressoras/[id]/manutencao | Modal/página de histórico de manutenção para impressora específica |

## 4. Definições de API

### 4.1 API Principal

**Histórico de Manutenção**

```
GET /api/printers/[id]/maintenance
```

Resposta:
| Nome do Parâmetro | Tipo do Parâmetro | Descrição |
|-------------------|-------------------|-----------|
| id | string | ID do registro de manutenção |
| printer_id | string | ID da impressora |
| problem_date | string | Data do problema (ISO format) |
| description | string | Descrição do problema |
| status | string | Status: "Pendente", "Em andamento", "Consertado" |
| cost | number | Valor da manutenção (opcional) |
| company_name | string | Nome da empresa responsável |
| created_at | string | Data de criação do registro |

```
POST /api/printers/[id]/maintenance
```

Requisição:
| Nome do Parâmetro | Tipo do Parâmetro | Obrigatório | Descrição |
|-------------------|-------------------|-------------|-----------|
| problem_date | string | true | Data do problema |
| description | string | true | Descrição do problema |
| status | string | true | Status da manutenção |
| cost | number | false | Valor da manutenção |
| company_name | string | false | Nome da empresa |

```
PUT /api/maintenance/[id]
```

Requisição:
| Nome do Parâmetro | Tipo do Parâmetro | Obrigatório | Descrição |
|-------------------|-------------------|-------------|-----------|
| problem_date | string | true | Data do problema |
| description | string | true | Descrição do problema |
| status | string | true | Status da manutenção |
| cost | number | false | Valor da manutenção |
| company_name | string | false | Nome da empresa |

```
DELETE /api/maintenance/[id]
```

Resposta:
| Nome do Parâmetro | Tipo do Parâmetro | Descrição |
|-------------------|-------------------|-----------|
| success | boolean | Status da operação |
| message | string | Mensagem de confirmação |

## 5. Arquitetura do Servidor

```mermaid
graph TD
    A[Cliente / Frontend] --> B[Next.js API Routes]
    B --> C[Camada de Serviço]
    C --> D[Camada de Acesso a Dados]
    D --> E[(SQLite Database - pasta 'banco de dados')]

    subgraph Servidor
        B
        C
        D
    end
```

## 6. Modelo de Dados

### 6.1 Definição do Modelo de Dados

```mermaid
erDiagram
    PRINTERS ||--o{ MAINTENANCE_RECORDS : has
    
    PRINTERS {
        uuid id PK
        string name
        string model
        string serial_number
        uuid sector_id FK
        string status
        timestamp created_at
        timestamp updated_at
    }
    
    MAINTENANCE_RECORDS {
        uuid id PK
        uuid printer_id FK
        date problem_date
        text description
        string status
        decimal cost
        string company_name
        timestamp created_at
        timestamp updated_at
    }
```

### 6.2 Linguagem de Definição de Dados (SQLite)

**Tabela de Registros de Manutenção (maintenance_records)**

```sql
-- criar tabela
CREATE TABLE maintenance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    printer_id INTEGER NOT NULL,
    problem_date DATE NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Pendente', 'Em andamento', 'Consertado')),
    cost REAL,
    company_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (printer_id) REFERENCES printers(id)
);

-- criar índices
CREATE INDEX idx_maintenance_records_printer_id ON maintenance_records(printer_id);
CREATE INDEX idx_maintenance_records_problem_date ON maintenance_records(problem_date DESC);
CREATE INDEX idx_maintenance_records_status ON maintenance_records(status);

-- trigger para atualizar updated_at
CREATE TRIGGER update_maintenance_records_updated_at 
    AFTER UPDATE ON maintenance_records
    FOR EACH ROW
BEGIN
    UPDATE maintenance_records SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- dados iniciais (exemplo)
INSERT INTO maintenance_records (printer_id, problem_date, description, status, cost, company_name)
VALUES 
    (1, '2024-01-15', 'Problema no alimentador de papel', 'Consertado', 150.00, 'TechFix Ltda'),
    (1, '2024-02-20', 'Toner vazando', 'Em andamento', NULL, 'RepairPro'),
    (2, '2024-01-10', 'Impressão com falhas', 'Pendente', NULL, NULL);
```