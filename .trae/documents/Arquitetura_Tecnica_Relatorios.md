# Documento de Arquitetura Técnica - Aba de Relatórios

## 1. Arquitetura do Sistema

```mermaid
graph TD
    A[Navegador do Usuário] --> B[Aplicação React Frontend]
    B --> C[APIs Next.js]
    C --> D[Banco de Dados JSON]
    C --> E[Serviço de Exportação PDF]
    
    subgraph "Camada Frontend"
        B
        F[Componentes de Relatórios]
        G[Hooks de Dados]
        H[Componentes de Gráficos]
    end
    
    subgraph "Camada de APIs"
        C
        I[APIs de Relatórios]
        J[APIs de Dados Base]
    end
    
    subgraph "Camada de Dados"
        D
        K[Tabelas: supplies, printers, movements, maintenance_records]
    end
    
    subgraph "Serviços Externos"
        E
        L[Biblioteca jsPDF]
    end
```

## 2. Descrição das Tecnologias

- **Frontend**: React@18 + TypeScript + Tailwind CSS@3 + Next.js@14
- **Backend**: Next.js API Routes + Middleware de Autenticação
- **Banco de Dados**: Sistema JSON personalizado (compatível com estrutura SQLite existente)
- **Gráficos**: Recharts para visualizações interativas
- **Exportação**: jsPDF + html2canvas para geração de relatórios PDF
- **UI Components**: Shadcn/ui + Lucide React para ícones

## 3. Definições de Rotas

| Rota | Propósito |
|------|-----------|
| /relatorios | Página principal de relatórios com navegação por abas |
| /relatorios?tab=toners | Aba de relatório de toners (via query parameter) |
| /relatorios?tab=manutencao | Aba de histórico de manutenção |
| /relatorios?tab=previsao | Aba de previsão de compra de toner |
| /relatorios?tab=setores | Aba de relatório por setor/subsetor |

## 4. Definições de APIs

### 4.1 APIs Principais de Relatórios

**Relatório de Inventário de Toners**
```
GET /api/reports/toner-inventory
```

Request:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| model | string | false | Filtrar por modelo específico |
| brand | string | false | Filtrar por marca |
| low_stock_only | boolean | false | Mostrar apenas itens com estoque baixo |

Response:
| Nome do Parâmetro | Tipo | Descrição |
|-------------------|------|-----------|
| supplies | array | Lista de suprimentos com informações de estoque |
| total_items | number | Total de itens no inventário |
| low_stock_count | number | Quantidade de itens com estoque baixo |

Exemplo:
```json
{
  "supplies": [
    {
      "id": "sup-1",
      "name": "Toner HP CF217A",
      "type": "toner",
      "color": "preto",
      "brand": "HP",
      "model": "CF217A",
      "current_stock": 15,
      "min_stock": 5,
      "unit_price": 89.90,
      "days_remaining": 45,
      "status": "normal"
    }
  ],
  "total_items": 25,
  "low_stock_count": 3
}
```

**Histórico de Manutenção por Impressora**
```
GET /api/reports/maintenance-history
```

Request:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| printer_id | string | false | ID da impressora específica |
| start_date | string | false | Data inicial (YYYY-MM-DD) |
| end_date | string | false | Data final (YYYY-MM-DD) |
| status | string | false | Status da manutenção |

Response:
| Nome do Parâmetro | Tipo | Descrição |
|-------------------|------|-----------|
| maintenance_records | array | Lista de registros de manutenção |
| total_cost | number | Custo total das manutenções |
| avg_cost | number | Custo médio por manutenção |
| top_companies | array | Empresas mais utilizadas |

**Previsão de Compra de Toner**
```
GET /api/reports/purchase-forecast
```

Request:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| analysis_period | number | false | Período de análise em meses (padrão: 6) |
| projection_period | number | false | Período de projeção em meses (6 ou 12) |

Response:
| Nome do Parâmetro | Tipo | Descrição |
|-------------------|------|-----------|
| forecasts | array | Previsões por suprimento |
| total_investment | number | Investimento total estimado |
| urgent_purchases | array | Compras urgentes recomendadas |

**Relatório de Impressoras por Setor**
```
GET /api/reports/printers-by-sector
```

Request:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| sector_id | string | false | Filtrar por setor específico |
| subsector_id | string | false | Filtrar por subsetor específico |
| include_consumption | boolean | false | Incluir dados de consumo |

Response:
| Nome do Parâmetro | Tipo | Descrição |
|-------------------|------|-----------|
| printers | array | Lista de impressoras com consumo |
| sector_summary | array | Resumo por setor |
| consumption_ranking | array | Ranking de consumo |

**Exportação de Relatórios em PDF**
```
POST /api/reports/export-pdf
```

Request:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| report_type | string | true | Tipo do relatório (toners, maintenance, forecast, sectors) |
| filters | object | false | Filtros aplicados |
| data | object | true | Dados do relatório para exportação |

Response:
| Nome do Parâmetro | Tipo | Descrição |
|-------------------|------|-----------|
| pdf_url | string | URL temporária para download do PDF |
| filename | string | Nome do arquivo gerado |

## 5. Arquitetura do Servidor

```mermaid
graph TD
    A[Cliente / Frontend] --> B[Camada de Controladores]
    B --> C[Camada de Serviços]
    C --> D[Camada de Repositório]
    D --> E[(Banco de Dados JSON)]
    
    subgraph Servidor
        B
        C
        D
        F[Middleware de Autenticação]
        G[Serviço de PDF]
        H[Serviço de Análise Preditiva]
    end
```

## 6. Modelo de Dados

### 6.1 Definição do Modelo de Dados

```mermaid
erDiagram
    SUPPLIES ||--o{ MOVEMENTS : has
    PRINTERS ||--o{ MOVEMENTS : uses
    PRINTERS ||--o{ MAINTENANCE_RECORDS : has
    SECTORS ||--o{ PRINTERS : contains
    SUBSECTORS ||--o{ PRINTERS : contains
    SECTORS ||--o{ SUBSECTORS : has

    SUPPLIES {
        string id PK
        string name
        string type
        string color
        string brand
        string model
        int current_stock
        int min_stock
        real unit_price
        text created_at
    }
    
    PRINTERS {
        string id PK
        string name
        string brand
        string model
        string type
        string sector_id FK
        string subsector_id FK
        string supply_id FK
        string status
        text created_at
    }
    
    MOVEMENTS {
        string id PK
        string type
        string supply_id FK
        string printer_id FK
        string sector_id FK
        int quantity
        string responsible
        text movement_date
    }
    
    MAINTENANCE_RECORDS {
        int id PK
        string printer_id FK
        text problem_date
        text description
        string status
        real cost
        string company_name
        text created_at
    }
    
    SECTORS {
        string id PK
        string name
        text description
        boolean is_deposit
    }
    
    SUBSECTORS {
        string id PK
        string name
        string sector_id FK
        text description
        string responsible
    }
```

### 6.2 Linguagem de Definição de Dados

**Tabela de Relatórios de Cache (Nova)**
```sql
-- Criar tabela para cache de relatórios
CREATE TABLE IF NOT EXISTS report_cache (
    id TEXT PRIMARY KEY,
    report_type TEXT NOT NULL,
    filters TEXT, -- JSON string com filtros aplicados
    data TEXT NOT NULL, -- JSON string com dados do relatório
    generated_at TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT NOT NULL,
    user_id TEXT
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_report_cache_type ON report_cache(report_type);
CREATE INDEX IF NOT EXISTS idx_report_cache_expires ON report_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_report_cache_user ON report_cache(user_id);

-- Dados iniciais para teste de relatórios
INSERT INTO report_cache (id, report_type, filters, data, generated_at, expires_at)
VALUES 
('cache-1', 'toner_inventory', '{}', '{"total_items": 25, "low_stock_count": 3}', datetime('now'), datetime('now', '+1 hour')),
('cache-2', 'maintenance_summary', '{}', '{"total_cost": 1250.00, "avg_cost": 156.25}', datetime('now'), datetime('now', '+1 hour'));
```

**Extensões nas Tabelas Existentes**
```sql
-- Adicionar campos para análise preditiva na tabela movements
ALTER TABLE movements ADD COLUMN consumption_rate REAL DEFAULT 0;
ALTER TABLE movements ADD COLUMN seasonal_factor REAL DEFAULT 1.0;

-- Adicionar campos de análise na tabela supplies
ALTER TABLE supplies ADD COLUMN avg_monthly_consumption REAL DEFAULT 0;
ALTER TABLE supplies ADD COLUMN last_purchase_date TEXT;
ALTER TABLE supplies ADD COLUMN forecast_6m INTEGER DEFAULT 0;
ALTER TABLE supplies ADD COLUMN forecast_12m INTEGER DEFAULT 0;

-- Criar índices para relatórios
CREATE INDEX IF NOT EXISTS idx_movements_date ON movements(movement_date DESC);
CREATE INDEX IF NOT EXISTS idx_movements_supply_date ON movements(supply_id, movement_date DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_printer_date ON maintenance_records(printer_id, problem_date DESC);
```