# Arquitetura Técnica - Sistema de Relatórios por Impressora

## 1. Architecture design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[API Routes]
    C --> D[SQLite Database]
    
    subgraph "Frontend Layer"
        B
        E[Chart.js/Recharts]
        F[PDF Export Library]
    end
    
    subgraph "Backend Layer"
        C
        G[Database Queries]
        H[Data Processing]
    end
    
    subgraph "Data Layer"
        D
        I[Printers Table]
        J[Movements Table]
        K[Maintenance Records Table]
        L[Supplies Table]
    end
```

## 2. Technology Description
- Frontend: React@18 + tailwindcss@3 + vite + recharts + jspdf
- Backend: Next.js API Routes
- Database: SQLite (External - "banco de dados" folder)

## 3. Route definitions
| Route | Purpose |
|-------|---------|
| /relatorios | Página principal de relatórios com seleção de impressora e análise de gastos |

## 4. API definitions

### 4.1 Core API

**Buscar lista de impressoras**
```
GET /api/reports/printers
```

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| printers | array | Lista de impressoras com id e nome |

**Buscar gastos com suprimentos por impressora**
```
GET /api/reports/supply-costs/{printer_id}?start_date={date}&end_date={date}
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| printer_id | string | true | ID da impressora |
| start_date | string | true | Data início (YYYY-MM-DD) |
| end_date | string | true | Data fim (YYYY-MM-DD) |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| movements | array | Lista de movimentações de saída com valores |
| total_cost | number | Custo total no período |

**Buscar gastos com manutenção por impressora**
```
GET /api/reports/maintenance-costs/{printer_id}?start_date={date}&end_date={date}
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| printer_id | string | true | ID da impressora |
| start_date | string | true | Data início (YYYY-MM-DD) |
| end_date | string | true | Data fim (YYYY-MM-DD) |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| maintenance_records | array | Lista de manutenções com custos |
| total_cost | number | Custo total no período |

## 5. Server architecture diagram

```mermaid
graph TD
    A[Client Request] --> B[Next.js API Route]
    B --> C[Query Builder]
    C --> D[SQLite Database]
    D --> E[Data Processing]
    E --> F[Response Formatting]
    F --> G[JSON Response]
    
    subgraph "API Layer"
        B
        C
        E
        F
    end
    
    subgraph "Data Layer"
        D
    end
```

## 6. Data model

### 6.1 Data model definition

```mermaid
erDiagram
    PRINTERS ||--o{ MOVEMENTS : has
    PRINTERS ||--o{ MAINTENANCE_RECORDS : has
    SUPPLIES ||--o{ MOVEMENTS : involves
    
    PRINTERS {
        int id PK
        string name
        string model
        string status
        datetime created_at
    }
    
    MOVEMENTS {
        int id PK
        int printer_id FK
        int supply_id FK
        string type
        int quantity
        decimal unit_price
        decimal total_value
        datetime movement_date
    }
    
    MAINTENANCE_RECORDS {
        int id PK
        int printer_id FK
        string service_type
        text description
        decimal cost
        datetime maintenance_date
        string status
    }
    
    SUPPLIES {
        int id PK
        string name
        string type
        decimal unit_price
        int stock_quantity
    }
```

### 6.2 Data Definition Language

**Consultas SQL para Gastos com Suprimentos**
```sql
-- Buscar gastos com suprimentos por impressora e período
SELECT 
    m.movement_date,
    s.name as supply_name,
    s.type as supply_type,
    m.quantity,
    m.unit_price,
    m.total_value,
    (m.quantity * m.unit_price) as calculated_cost
FROM movements m
JOIN supplies s ON m.supply_id = s.id
WHERE m.printer_id = ? 
    AND m.type = 'saida'
    AND m.movement_date BETWEEN ? AND ?
ORDER BY m.movement_date DESC;

-- Calcular total de gastos com suprimentos
SELECT 
    SUM(m.quantity * m.unit_price) as total_supply_cost,
    COUNT(*) as total_movements
FROM movements m
WHERE m.printer_id = ? 
    AND m.type = 'saida'
    AND m.movement_date BETWEEN ? AND ?;
```

**Consultas SQL para Gastos com Manutenção**
```sql
-- Buscar gastos com manutenção por impressora e período
SELECT 
    mr.maintenance_date,
    mr.service_type,
    mr.description,
    mr.cost,
    mr.status
FROM maintenance_records mr
WHERE mr.printer_id = ?
    AND mr.maintenance_date BETWEEN ? AND ?
ORDER BY mr.maintenance_date DESC;

-- Calcular total de gastos com manutenção
SELECT 
    SUM(mr.cost) as total_maintenance_cost,
    COUNT(*) as total_services
FROM maintenance_records mr
WHERE mr.printer_id = ?
    AND mr.maintenance_date BETWEEN ? AND ?;
```

**Consulta para Lista de Impressoras**
```sql
-- Buscar todas as impressoras para seleção
SELECT 
    id,
    name,
    model,
    status
FROM printers
ORDER BY name ASC;
```