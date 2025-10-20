# Sistema de Relatórios - Histórico de Gastos por Impressora

## 1. Product Overview
Sistema de relatórios focado no controle de gastos por impressora, permitindo análise detalhada dos custos de suprimentos e manutenção de cada equipamento.
- Soluciona a necessidade de controle financeiro específico por impressora, separando gastos operacionais (suprimentos) de gastos de manutenção.
- Destinado a gestores que precisam monitorar custos e tomar decisões sobre substituição ou manutenção de equipamentos.

## 2. Core Features

### 2.1 User Roles
| Role | Registration Method | Core Permissions |
|------|---------------------|------------------|
| Gestor | Acesso direto ao sistema | Visualizar todos os relatórios, exportar dados, analisar custos |

### 2.2 Feature Module
Nossa funcionalidade de relatórios consiste nas seguintes seções principais:
1. **Seleção de Impressora**: dropdown para escolha da impressora, filtros de período.
2. **Gastos com Suprimentos**: histórico de consumo de toner/tinta com valores e gráficos.
3. **Gastos com Manutenção**: histórico de manutenções realizadas com custos detalhados.

### 2.3 Page Details
| Page Name | Module Name | Feature description |
|-----------|-------------|---------------------|
| Relatórios | Seleção de Impressora | Dropdown com lista de todas as impressoras cadastradas, campos de data início/fim para filtro de período |
| Relatórios | Gastos com Suprimentos | Exibe tabela com histórico de movimentações de saída (toner/tinta) da impressora selecionada, cálculo de valores totais, gráfico de evolução temporal dos gastos |
| Relatórios | Gastos com Manutenção | Mostra tabela com registros de manutenção da impressora, custos detalhados por serviço, total gasto em manutenção no período |
| Relatórios | Exportação PDF | Gera relatório completo em PDF com ambas as categorias de gastos, gráficos e totalizadores |

## 3. Core Process
**Fluxo Principal do Usuário:**
1. Acessa a aba "Relatórios"
2. Seleciona uma impressora específica no dropdown
3. Define o período desejado (data início e fim)
4. Visualiza duas seções distintas:
   - Gastos com Suprimentos (consumo de toner/tinta)
   - Gastos com Manutenção (serviços realizados)
5. Analisa gráficos de evolução temporal
6. Exporta relatório completo em PDF se necessário

```mermaid
graph TD
    A[Página Relatórios] --> B[Selecionar Impressora]
    B --> C[Definir Período]
    C --> D[Gastos com Suprimentos]
    C --> E[Gastos com Manutenção]
    D --> F[Gráficos e Tabelas]
    E --> G[Histórico de Serviços]
    F --> H[Exportar PDF]
    G --> H[Exportar PDF]
```

## 4. User Interface Design
### 4.1 Design Style
- **Cores primárias**: Azul (#3B82F6) para elementos principais, Verde (#10B981) para gastos com suprimentos
- **Cores secundárias**: Laranja (#F59E0B) para gastos com manutenção, Cinza (#6B7280) para elementos neutros
- **Botões**: Estilo arredondado com sombra sutil
- **Fontes**: Inter, tamanhos 14px para texto, 16px para títulos, 12px para labels
- **Layout**: Card-based com navegação superior, seções bem definidas
- **Ícones**: Lucide icons para consistência, ícones específicos para cada tipo de gasto

### 4.2 Page Design Overview
| Page Name | Module Name | UI Elements |
|-----------|-------------|-------------|
| Relatórios | Seleção de Impressora | Dropdown estilizado com busca, campos de data com calendário, botão "Filtrar" em azul |
| Relatórios | Gastos com Suprimentos | Card verde claro, tabela com colunas (Data, Item, Quantidade, Valor), gráfico de linha temporal, total destacado |
| Relatórios | Gastos com Manutenção | Card laranja claro, tabela com colunas (Data, Serviço, Descrição, Valor), gráfico de barras, total destacado |
| Relatórios | Exportação PDF | Botão flutuante no canto inferior direito, ícone de download, cor azul |

### 4.3 Responsiveness
Desktop-first com adaptação para tablets. Interface otimizada para visualização de dados tabulares e gráficos em telas maiores.