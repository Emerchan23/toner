# Arquitetura Técnica - Relatórios de Impressoras e Toners

## 1. Arquitetura do Sistema

```mermaid
graph TD
    A[Navegador do Usuário] --> B[Aplicação React Frontend]
    B --> C[APIs de Relatórios]
    C --> D[Banco SQLite]
    C --> E[Serviço de PDF]
    
    subgraph "Camada Frontend"
        B
        F[Componentes de Relatório]
        G[Hooks de Dados]
    end
    
    subgraph "Camada de APIs"
        C
        H[API Impressoras]
        I[API Toners]
        J[API Exportação]
    end
    
    subgraph "Camada de Dados"
        D
        K[Tabela printers]
        L[Tabela sectors]
        M[Tabela supplies]
    end
    
    subgraph "Serviços Externos"
        E
    end
```

## 2. Descrição das Tecnologias

- Frontend: React@18 + Next.js@14 + TypeScript + Tailwind CSS
- Backend: APIs Next.js integradas
- Banco de Dados: SQLite (pasta externa "banco de dados")
- Exportação: jsPDF + html2canvas para geração de PDFs
- Gráficos: Recharts para visualizações

## 3. Definições de Rotas

| Rota | Propósito |
|------|-----------|
| /relatorios | Página principal de relatórios com abas para impressoras e toners |
| /api/reports/printers | API para dados de relatório de impressoras |
| /api/reports/supplies | API para dados de relatório de toners/suprimentos |
| /api/reports/export | API para exportação de relatórios em PDF |

## 4. Definições de APIs

### 4.1 APIs Principais

**Relatório de Status de Impressoras**
```
GET /api/reports/printers
```

Parâmetros de Query:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| sector_id | number | false | Filtrar por setor específico |
| deposit_only | boolean | false | Mostrar apenas setores de depósito |
| status | string | false | Filtrar por status (production/stock) |

Resposta:
| Nome do Campo | Tipo | Descrição |
|---------------|------|-----------|
| total_printers | number | Total de impressoras no sistema |
| production_count | number | Impressoras em produção |
| stock_count | number | Impressoras em estoque |
| printers | array | Lista detalhada de impressoras |

Exemplo de Resposta:
```json
{
  "total_printers": 45,
  "production_count": 32,
  "stock_count": 13,
  "printers": [
    {
      "id": 1,
      "model": "HP LaserJet Pro",
      "serial": "ABC123",
      "sector_name": "Administração",
      "status": "production",
      "is_deposit": false
    }
  ]
}
```

**Relatório de Estoque de Toners**
```
GET /api/reports/supplies
```

Parâmetros de Query:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| type | string | false | Filtrar por tipo (toner/ink) |
| model | string | false | Filtrar por modelo específico |
| low_stock | boolean | false | Mostrar apenas itens com estoque baixo |

Resposta:
| Nome do Campo | Tipo | Descrição |
|---------------|------|-----------|
| total_models | number | Total de modelos diferentes |
| total_stock | number | Total de unidades em estoque |
| low_stock_count | number | Modelos com estoque baixo |
| supplies | array | Lista detalhada de suprimentos |

Exemplo de Resposta:
```json
{
  "total_models": 15,
  "total_stock": 234,
  "low_stock_count": 3,
  "supplies": [
    {
      "id": 1,
      "model": "HP 85A",
      "type": "toner",
      "current_stock": 25,
      "min_stock": 10,
      "status": "adequate"
    }
  ]
}
```

**Exportação de Relatórios**
```
POST /api/reports/export
```

Requisição:
| Nome do Parâmetro | Tipo | Obrigatório | Descrição |
|-------------------|------|-------------|-----------|
| report_type | string | true | Tipo do relatório (printers/supplies) |
| filters | object | false | Filtros aplicados |
| format | string | true | Formato de exportação (pdf) |

Resposta:
| Nome do Campo | Tipo | Descrição |
|---------------|------|-----------|
| success | boolean | Status da exportação |
| download_url | string | URL para download do PDF |
| filename | string | Nome do arquivo gerado |

## 5. Modelo de Dados

### 5.1 Definição do Modelo de Dados

```mermaid
erDiagram
    PRINTERS ||--o{ SECTORS : "belongs_to"
    SECTORS ||--o{ SUPPLIES : "stores"
    PRINTERS ||--o{ PRINTER_SUPPLIES : "uses"
    SUPPLIES ||--o{ PRINTER_SUPPLIES : "compatible_with"

    PRINTERS {
        int id PK
        string model
        string serial_number
        int sector_id FK
        string status
        datetime created_at
        datetime updated_at
    }
    
    SECTORS {
        int id PK
        string name
        boolean deposit
        datetime created_at
        datetime updated_at
    }
    
    SUPPLIES {
        int id PK
        string model
        string type
        int current_stock
        int min_stock
        decimal unit_price
        datetime created_at
        datetime updated_at
    }
    
    PRINTER_SUPPLIES {
        int id PK
        int printer_id FK
        int supply_id FK
        datetime created_at
    }
```

### 5.2 Consultas SQL para Relatórios

**Consulta para Status de Impressoras**
```sql
-- Contagem de impressoras por status
SELECT 
    COUNT(CASE WHEN s.deposit = 0 THEN 1 END) as production_count,
    COUNT(CASE WHEN s.deposit = 1 THEN 1 END) as stock_count,
    COUNT(*) as total_printers
FROM printers p
JOIN sectors s ON p.sector_id = s.id
WHERE p.status = 'active';

-- Lista detalhada de impressoras
SELECT 
    p.id,
    p.model,
    p.serial_number,
    s.name as sector_name,
    CASE WHEN s.deposit = 1 THEN 'stock' ELSE 'production' END as status,
    s.deposit as is_deposit
FROM printers p
JOIN sectors s ON p.sector_id = s.id
WHERE p.status = 'active'
ORDER BY s.name, p.model;
```

**Consulta para Estoque de Toners**
```sql
-- Resumo do estoque
SELECT 
    COUNT(DISTINCT model) as total_models,
    SUM(current_stock) as total_stock,
    COUNT(CASE WHEN current_stock <= min_stock THEN 1 END) as low_stock_count
FROM supplies
WHERE status = 'active';

-- Lista detalhada de suprimentos
SELECT 
    id,
    model,
    type,
    current_stock,
    min_stock,
    unit_price,
    CASE 
        WHEN current_stock <= min_stock THEN 'low'
        WHEN current_stock <= (min_stock * 2) THEN 'medium'
        ELSE 'adequate'
    END as stock_status
FROM supplies
WHERE status = 'active'
ORDER BY type, model;
```

**Índices Recomendados**
```sql
-- Otimização para consultas de relatórios
CREATE INDEX idx_printers_sector_status ON printers(sector_id, status);
CREATE INDEX idx_sectors_deposit ON sectors(deposit);
CREATE INDEX idx_supplies_type_status ON supplies(type, status);
CREATE INDEX idx_supplies_stock_levels ON supplies(current_stock, min_stock);
```