# Documento de Arquitetura Técnica - Cadastro de Dados da Empresa

## 1. Design da Arquitetura

```mermaid
graph TD
  A[Navegador do Usuário] --> B[Aplicação React Frontend]
  B --> C[API Routes Next.js]
  C --> D[Banco SQLite Externo]
  C --> E[Biblioteca jsPDF]
  
  subgraph "Camada Frontend"
    B
  end
  
  subgraph "Camada Backend"
    C
    E
  end
  
  subgraph "Camada de Dados"
    D
  end
```

## 2. Descrição das Tecnologias
- Frontend: React@18 + TypeScript + Tailwind CSS + shadcn/ui
- Backend: Next.js API Routes + SQLite3
- Geração PDF: jsPDF
- Validação: Zod para validação de esquemas
- Banco de Dados: SQLite (localizado fora da pasta do sistema)

## 3. Definições de Rotas

| Rota | Propósito |
|------|-----------|
| /configuracoes | Página de configurações com nova aba "Dados da Empresa" |
| /relatorios | Página de relatórios com PDFs que incluem dados da empresa |

## 4. Definições de API

### 4.1 API Principal

**Dados da empresa relacionados**

```
GET /api/company
```

Resposta:
| Nome do Parâmetro | Tipo do Parâmetro | Descrição |
|-------------------|-------------------|-----------|
| id | number | ID único da empresa |
| name | string | Nome da empresa |
| corporate_name | string | Razão social |
| cnpj | string | CNPJ formatado |
| address | string | Endereço completo |
| created_at | string | Data de criação |
| updated_at | string | Data de atualização |

Exemplo:
```json
{
  "id": 1,
  "name": "TechCorp Soluções",
  "corporate_name": "TechCorp Soluções em Tecnologia LTDA",
  "cnpj": "12.345.678/0001-90",
  "address": "Rua das Flores, 123, Centro, São Paulo - SP, CEP: 01234-567",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

```
POST /api/company
```

Requisição:
| Nome do Parâmetro | Tipo do Parâmetro | Obrigatório | Descrição |
|-------------------|-------------------|-------------|-----------|
| name | string | true | Nome da empresa |
| corporate_name | string | true | Razão social |
| cnpj | string | true | CNPJ (apenas números) |
| address | string | true | Endereço completo |

```
PUT /api/company
```

Requisição:
| Nome do Parâmetro | Tipo do Parâmetro | Obrigatório | Descrição |
|-------------------|-------------------|-------------|-----------|
| name | string | true | Nome da empresa |
| corporate_name | string | true | Razão social |
| cnpj | string | true | CNPJ (apenas números) |
| address | string | true | Endereço completo |

Exemplo de Requisição:
```json
{
  "name": "TechCorp Soluções",
  "corporate_name": "TechCorp Soluções em Tecnologia LTDA",
  "cnpj": "12345678000190",
  "address": "Rua das Flores, 123, Centro, São Paulo - SP, CEP: 01234-567"
}
```

## 5. Diagrama da Arquitetura do Servidor

```mermaid
graph TD
  A[Cliente / Frontend] --> B[Camada de Controlador]
  B --> C[Camada de Serviço]
  C --> D[Camada de Repositório]
  D --> E[(Banco SQLite)]
  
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
  COMPANY {
    int id PK
    string name
    string corporate_name
    string cnpj
    string address
    datetime created_at
    datetime updated_at
  }
```

### 6.2 Linguagem de Definição de Dados

**Tabela da Empresa (company)**

```sql
-- criar tabela
CREATE TABLE company (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(255) NOT NULL,
    corporate_name VARCHAR(255) NOT NULL,
    cnpj VARCHAR(18) UNIQUE NOT NULL,
    address TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- criar índices
CREATE INDEX idx_company_cnpj ON company(cnpj);

-- trigger para atualizar updated_at
CREATE TRIGGER update_company_timestamp 
    AFTER UPDATE ON company
    FOR EACH ROW
BEGIN
    UPDATE company SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- dados iniciais (opcional)
INSERT INTO company (name, corporate_name, cnpj, address) 
VALUES (
    'Empresa Exemplo',
    'Empresa Exemplo LTDA',
    '12345678000190',
    'Rua Exemplo, 123, Centro, Cidade - UF, CEP: 12345-678'
);
```