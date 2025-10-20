# Arquitetura Técnica - Dashboard Consumo de Impressoras

## 1. Arquitetura do Sistema

```mermaid
graph TD
    A[Dashboard Frontend] --> B[API Dashboard]
    B --> C[Serviço de Consumo]
    C --> D[Banco SQLite]
    
    subgraph "Frontend Layer"
        A
    end
    
    subgraph "API Layer"
        B
        C
    end
    
    subgraph "Data Layer"
        D
    end
```

## 2. Tecnologias Utilizadas

- **Frontend**: React@18 + Next.js + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Ícones**: Lucide React
- **Banco**: SQLite (existente)
- **API**: Next.js API Routes

## 3. Estrutura de Rotas

| Rota | Propósito | Método |
|------|-----------|--------|
| `/` | Dashboard principal com novos cards | GET |
| `/api/reports/dashboard` | Dados do dashboard (expandido) | GET |
| `/api/reports/printer-consumption` | Consumo específico por impressora | GET |

## 4. APIs Necessárias

### 4.1 Expansão da API Dashboard

**Endpoint**: `GET /api/reports/dashboard`

**Resposta Expandida**:
```json
{
  "totalSupplies": 150,
  "totalPrinters": 25,
  "lowStockSupplies": 5,
  "lowSupplyPrinters": 3,
  "consumptionBySector": [...],
  "lowStockDetails": [...],
  "printerConsumption": {
    "highest": {
      "printer_name": "HP LaserJet Pro 001",
      "printer_id": 1,
      "total_consumption": 45,
      "period": "últimos 30 dias"
    },
    "lowest": {
      "printer_name": "Canon Pixma 005",
      "printer_id": 5,
      "total_consumption": 2,
      "period": "últimos 30 dias"
    }
  }
}
```

### 4.2 API Específica de Consumo

**Endpoint**: `GET /api/reports/printer-consumption`

**Parâmetros**:
| Parâmetro | Tipo | Obrigatório | Descrição |
|-----------|------|-------------|-----------|
| period | string | não | Período de análise (default: 30 dias) |
| printer_id | number | não | ID específico da impressora |

**Resposta**:
```json
{
  "period": "2024-01-01 to 2024-01-31",
  "printers": [
    {
      "printer_id": 1,
      "printer_name": "HP LaserJet Pro 001",
      "sector_name": "Administração",
      "total_consumption": 45,
      "supply_details": [
        {
          "supply_name": "Toner HP 85A",
          "quantity": 3
        }
      ]
    }
  ],
  "highest_consumption": {
    "printer_id": 1,
    "printer_name": "HP LaserJet Pro 001",
    "total_consumption": 45
  },
  "lowest_consumption": {
    "printer_id": 5,
    "printer_name": "Canon Pixma 005",
    "total_consumption": 2
  }
}
```

## 5. Consultas SQL

### 5.1 Consumo por Impressora

```sql
-- Buscar consumo de toner por impressora nos últimos 30 dias
SELECT 
    p.id as printer_id,
    p.name as printer_name,
    s.name as sector_name,
    SUM(m.quantity) as total_consumption,
    COUNT(m.id) as total_movements
FROM printers p
LEFT JOIN sectors s ON p.sector_id = s.id
LEFT JOIN movements m ON m.printer_id = p.id
LEFT JOIN supplies sup ON m.supply_id = sup.id
WHERE m.type = 'out'
    AND m.movement_date >= date('now', '-30 days')
    AND sup.type IN ('toner', 'ink')
    AND p.status = 'active'
GROUP BY p.id, p.name, s.name
ORDER BY total_consumption DESC;
```

### 5.2 Impressora com Maior Consumo

```sql
-- Impressora que mais consome toner
SELECT 
    p.id as printer_id,
    p.name as printer_name,
    s.name as sector_name,
    SUM(m.quantity) as total_consumption
FROM printers p
LEFT JOIN sectors s ON p.sector_id = s.id
LEFT JOIN movements m ON m.printer_id = p.id
LEFT JOIN supplies sup ON m.supply_id = sup.id
WHERE m.type = 'out'
    AND m.movement_date >= date('now', '-30 days')
    AND sup.type IN ('toner', 'ink')
    AND p.status = 'active'
GROUP BY p.id, p.name, s.name
ORDER BY total_consumption DESC
LIMIT 1;
```

### 5.3 Impressora com Menor Consumo

```sql
-- Impressora que menos consome toner (excluindo zero)
SELECT 
    p.id as printer_id,
    p.name as printer_name,
    s.name as sector_name,
    COALESCE(SUM(m.quantity), 0) as total_consumption
FROM printers p
LEFT JOIN sectors s ON p.sector_id = s.id
LEFT JOIN movements m ON m.printer_id = p.id 
    AND m.type = 'out'
    AND m.movement_date >= date('now', '-30 days')
LEFT JOIN supplies sup ON m.supply_id = sup.id 
    AND sup.type IN ('toner', 'ink')
WHERE p.status = 'active'
GROUP BY p.id, p.name, s.name
HAVING total_consumption > 0
ORDER BY total_consumption ASC
LIMIT 1;
```

## 6. Componentes Frontend

### 6.1 Estrutura de Componentes

```
app/page.tsx (Dashboard)
├── StatCard (existente)
├── ConsumptionHighCard (novo)
├── ConsumptionLowCard (novo)
└── Gráficos existentes
```

### 6.2 Novos Componentes

**ConsumptionCard.tsx**
```typescript
interface ConsumptionCardProps {
  type: 'highest' | 'lowest'
  printerName: string
  consumption: number
  period: string
  loading?: boolean
}
```

### 6.3 Integração no Dashboard

**Posicionamento**: Após os 4 cards existentes, em nova linha
**Grid**: `grid-cols-1 md:grid-cols-2 gap-4`
**Responsividade**: Cards empilhados em mobile

## 7. Modelo de Dados

### 7.1 Tabelas Utilizadas

**Tabela `movements`** (existente)
```sql
CREATE TABLE movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supply_id INTEGER NOT NULL,
    printer_id INTEGER,
    sector_id INTEGER,
    quantity INTEGER NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('in', 'out')),
    movement_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    description TEXT,
    FOREIGN KEY (supply_id) REFERENCES supplies(id),
    FOREIGN KEY (printer_id) REFERENCES printers(id),
    FOREIGN KEY (sector_id) REFERENCES sectors(id)
);
```

**Tabela `printers`** (existente)
```sql
CREATE TABLE printers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    model TEXT,
    sector_id INTEGER,
    status TEXT DEFAULT 'active',
    FOREIGN KEY (sector_id) REFERENCES sectors(id)
);
```

**Tabela `supplies`** (existente)
```sql
CREATE TABLE supplies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    current_stock INTEGER DEFAULT 0,
    min_stock INTEGER DEFAULT 0
);
```

### 7.2 Índices Recomendados

```sql
-- Otimização para consultas de consumo
CREATE INDEX IF NOT EXISTS idx_movements_printer_date 
ON movements(printer_id, movement_date, type);

CREATE INDEX IF NOT EXISTS idx_movements_supply_type 
ON movements(supply_id, type, movement_date);

CREATE INDEX IF NOT EXISTS idx_printers_status 
ON printers(status);
```

## 8. Implementação

### 8.1 Ordem de Desenvolvimento

1. **Expandir API Dashboard** (`/api/reports/dashboard`)
2. **Criar consultas SQL** para consumo por impressora
3. **Desenvolver componentes** ConsumptionCard
4. **Integrar no Dashboard** principal
5. **Testes e otimização** de performance

### 8.2 Considerações de Performance

- **Cache**: Implementar cache de 5 minutos para dados de consumo
- **Lazy Loading**: Cards carregam após dados principais
- **Otimização SQL**: Usar índices apropriados
- **Fallback**: Dados padrão em caso de erro

### 8.3 Tratamento de Erros

- **API Error**: Exibir mensagem discreta no card
- **No Data**: Mostrar "Sem dados disponíveis"
- **Loading State**: Skeleton loading durante carregamento
- **Retry Logic**: Botão para tentar novamente em caso de erro