# Arquitetura Técnica - Relatórios de Previsão e Estoque

## 1. Arquitetura do Sistema

```mermaid
graph TD
    A[Navegador do Usuário] --> B[Aplicação React Frontend]
    B --> C[APIs de Relatórios]
    C --> D[Banco SQLite]
    C --> E[Algoritmo de Previsão]
    C --> F[Gerador de PDF]

    subgraph "Camada Frontend"
        B
    end

    subgraph "Camada de Serviços"
        C
        E
        F
    end

    subgraph "Camada de Dados"
        D
    end
```

## 2. Descrição das Tecnologias

- Frontend: React@18 + tailwindcss@3 + vite + lucide-react
- Backend: Next.js API Routes + SQLite
- Bibliotecas: jsPDF + html2canvas (PDF), recharts (gráficos), date-fns (datas)

## 3. Definições de Rotas

| Rota | Propósito |
|------|-----------|
| /relatorios | Página principal de relatórios com navegação por abas |
| /relatorios/previsao | Relatório de previsão de compra com análise de consumo |
| /relatorios/estoque | Relatório de estoque disponível com filtros e alertas |
| /relatorios/dashboard | Dashboard consolidado com indicadores e gráficos |

## 4. Definições de APIs

### 4.1 APIs Principais

**Análise de Consumo Histórico**
```
GET /api/reports/consumption-analysis
```

Parâmetros:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| period | string | true | Período de análise ("6months" ou "12months") |
| supply_type | string | false | Tipo de suprimento ("toner" ou "ink") |
| brand | string | false | Filtro por marca específica |

Resposta:
| Nome do Parâmetro | Tipo | Descrição |
|-------------------|------|-----------|
| monthly_consumption | array | Consumo mensal por item |
| average_consumption | object | Média de consumo por item |
| trend_analysis | object | Análise de tendências |
| recommendations | array | Recomendações de compra |

Exemplo:
```json
{
  "monthly_consumption": [
    {
      "month": "2024-01",
      "supply_id": 1,
      "supply_name": "Toner HP CF217A",
      "quantity_consumed": 15,
      "cost_consumed": 450.00
    }
  ],
  "average_consumption": {
    "supply_id_1": {
      "monthly_avg": 12.5,
      "trend": "stable",
      "seasonality": "low"
    }
  },
  "recommendations": [
    {
      "supply_id": 1,
      "supply_name": "Toner HP CF217A",
      "recommended_quantity": 25,
      "priority": "high",
      "estimated_cost": 750.00,
      "justification": "Consumo crescente nos últimos 3 meses"
    }
  ]
}
```

**Estoque Atual**
```
GET /api/reports/current-stock
```

Parâmetros:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| supply_type | string | false | Filtro por tipo ("toner" ou "ink") |
| status | string | false | Status do estoque ("low", "normal", "high") |
| brand | string | false | Filtro por marca |

Resposta:
| Nome do Parâmetro | Tipo | Descrição |
|-------------------|------|-----------|
| stock_items | array | Lista de itens em estoque |
| stock_summary | object | Resumo do estoque |
| low_stock_alerts | array | Alertas de estoque baixo |

**Previsão de Compras**
```
POST /api/reports/purchase-forecast
```

Requisição:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| analysis_period | string | true | Período para análise ("6months" ou "12months") |
| forecast_period | number | true | Meses para projetar (1-12) |
| supply_filters | object | false | Filtros específicos |

Resposta:
| Nome do Parâmetro | Tipo | Descrição |
|-------------------|------|-----------|
| forecast_data | array | Dados de previsão por item |
| total_investment | number | Investimento total estimado |
| savings_potential | number | Economia potencial |

## 5. Arquitetura do Servidor

```mermaid
graph TD
    A[Cliente / Frontend] --> B[Camada de Controladores]
    B --> C[Camada de Serviços]
    C --> D[Camada de Repositório]
    D --> E[(Banco SQLite)]

    subgraph Servidor
        B
        C
        D
    end

    subgraph "Serviços Especializados"
        F[Algoritmo de Previsão]
        G[Gerador de PDF]
        H[Analisador de Tendências]
    end

    C --> F
    C --> G
    C --> H
```

## 6. Modelo de Dados

### 6.1 Definição do Modelo de Dados

```mermaid
erDiagram
    SUPPLIES ||--o{ MOVEMENTS : has
    MOVEMENTS ||--|| PRINTERS : belongs_to
    SUPPLIES ||--|| SECTORS : stored_in

    SUPPLIES {
        int id PK
        string name
        string type
        string brand
        string model
        int quantity
        decimal unit_price
        string status
        int sector_id FK
        datetime created_at
        datetime updated_at
    }

    MOVEMENTS {
        int id PK
        int supply_id FK
        int printer_id FK
        string type
        int quantity
        decimal unit_price
        string reason
        datetime movement_date
        datetime created_at
    }

    PRINTERS {
        int id PK
        string name
        string brand
        string model
        string status
        int sector_id FK
        datetime created_at
    }

    CONSUMPTION_ANALYSIS {
        int id PK
        int supply_id FK
        string period
        decimal monthly_avg
        string trend
        decimal forecast_quantity
        datetime calculated_at
    }
```

### 6.2 Linguagem de Definição de Dados

**Tabela de Análise de Consumo (consumption_analysis)**
```sql
-- Criar tabela para cache de análises
CREATE TABLE IF NOT EXISTS consumption_analysis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supply_id INTEGER NOT NULL,
    analysis_period VARCHAR(20) NOT NULL, -- '6months', '12months'
    monthly_average DECIMAL(10,2) NOT NULL,
    trend_direction VARCHAR(20) DEFAULT 'stable', -- 'growing', 'declining', 'stable'
    seasonality_factor DECIMAL(5,2) DEFAULT 1.0,
    forecast_quantity INTEGER NOT NULL,
    confidence_level DECIMAL(5,2) DEFAULT 0.8,
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    FOREIGN KEY (supply_id) REFERENCES supplies(id),
    UNIQUE(supply_id, analysis_period)
);

-- Criar índices para performance
CREATE INDEX idx_consumption_supply_period ON consumption_analysis(supply_id, analysis_period);
CREATE INDEX idx_consumption_expires ON consumption_analysis(expires_at);
CREATE INDEX idx_movements_supply_date ON movements(supply_id, movement_date DESC);
CREATE INDEX idx_movements_type_date ON movements(type, movement_date DESC);

-- Dados iniciais para teste
INSERT INTO consumption_analysis (supply_id, analysis_period, monthly_average, trend_direction, forecast_quantity, expires_at)
SELECT 
    s.id,
    '6months',
    COALESCE(AVG(m.quantity), 0) as monthly_avg,
    'stable',
    COALESCE(AVG(m.quantity) * 3, 0) as forecast_qty,
    datetime('now', '+1 day')
FROM supplies s
LEFT JOIN movements m ON s.id = m.supply_id 
    AND m.type = 'saida' 
    AND m.movement_date >= datetime('now', '-6 months')
WHERE s.type IN ('toner', 'tinta')
GROUP BY s.id;
```

**Views para Relatórios**
```sql
-- View para consumo mensal
CREATE VIEW monthly_consumption AS
SELECT 
    strftime('%Y-%m', m.movement_date) as month,
    s.id as supply_id,
    s.name as supply_name,
    s.type as supply_type,
    s.brand,
    SUM(m.quantity) as quantity_consumed,
    SUM(m.quantity * m.unit_price) as cost_consumed,
    COUNT(m.id) as movement_count
FROM movements m
JOIN supplies s ON m.supply_id = s.id
WHERE m.type = 'saida'
GROUP BY strftime('%Y-%m', m.movement_date), s.id
ORDER BY month DESC, s.name;

-- View para estoque atual com alertas
CREATE VIEW current_stock_status AS
SELECT 
    s.*,
    CASE 
        WHEN s.quantity <= 5 THEN 'low'
        WHEN s.quantity <= 20 THEN 'normal'
        ELSE 'high'
    END as stock_status,
    COALESCE(ca.monthly_average, 0) as avg_monthly_consumption,
    CASE 
        WHEN COALESCE(ca.monthly_average, 0) > 0 
        THEN ROUND(s.quantity / ca.monthly_average, 1)
        ELSE NULL
    END as months_remaining,
    sect.name as sector_name
FROM supplies s
LEFT JOIN consumption_analysis ca ON s.id = ca.supply_id AND ca.analysis_period = '6months'
LEFT JOIN sectors sect ON s.sector_id = sect.id
WHERE s.type IN ('toner', 'tinta')
ORDER BY stock_status, s.name;
```