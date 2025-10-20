# Documento de Requisitos do Produto - Aba de Relatórios

## 1. Visão Geral do Produto

Sistema de relatórios avançados para gestão de toners e impressoras, fornecendo análises detalhadas de estoque, manutenção, previsões de compra e distribuição por setores. O módulo permite aos gestores tomar decisões informadas sobre aquisições, manutenções e otimização de recursos.

- **Objetivo principal**: Fornecer relatórios analíticos e preditivos para otimizar a gestão de suprimentos e impressoras
- **Usuários-alvo**: Gestores de TI, administradores de suprimentos e responsáveis por setores
- **Valor de mercado**: Redução de custos operacionais através de análises preditivas e controle detalhado de recursos

## 2. Funcionalidades Principais

### 2.1 Papéis de Usuário

| Papel | Método de Registro | Permissões Principais |
|-------|-------------------|----------------------|
| Usuário Padrão | Login com credenciais existentes | Visualizar relatórios básicos, filtrar dados |
| Administrador | Acesso administrativo | Acesso completo a todos os relatórios, exportação PDF |

### 2.2 Módulo de Funcionalidades

Nossos requisitos de relatórios consistem nas seguintes páginas principais:

1. **Página de Relatórios**: dashboard principal, navegação por abas, filtros globais, exportação PDF
2. **Relatório de Toners**: inventário completo, filtros por modelo, alertas de estoque baixo
3. **Histórico de Manutenção**: timeline por impressora, análise de custos, empresas prestadoras
4. **Previsão de Compra**: análise preditiva, projeções 6 meses/1 ano, recomendações de compra
5. **Relatório por Setor**: distribuição de impressoras, consumo estimado, análise comparativa

### 2.3 Detalhes das Páginas

| Nome da Página | Nome do Módulo | Descrição da Funcionalidade |
|----------------|----------------|----------------------------|
| Página de Relatórios | Dashboard Principal | Exibir navegação por abas, filtros de período, botão de exportação PDF global |
| Relatório de Toners | Inventário de Suprimentos | Listar todos os toners com estoque atual, filtrar por modelo/marca/cor, destacar itens com estoque baixo |
| Relatório de Toners | Alertas de Estoque | Mostrar alertas visuais para toners abaixo do estoque mínimo, calcular dias restantes baseado no consumo |
| Histórico de Manutenção | Seletor de Impressora | Permitir seleção de impressora específica, filtrar por período, mostrar status das manutenções |
| Histórico de Manutenção | Timeline de Manutenções | Exibir cronologia de manutenções, custos por período, empresas mais utilizadas |
| Previsão de Compra | Análise de Consumo | Calcular média de consumo baseada no histórico de saídas, identificar padrões sazonais |
| Previsão de Compra | Projeções Futuras | Gerar previsões para 6 meses e 1 ano, recomendar quantidades de compra, alertar sobre necessidades urgentes |
| Relatório por Setor | Lista de Impressoras | Mostrar todas as impressoras por setor/subsetor, filtrar por status, indicar consumo estimado |
| Relatório por Setor | Análise Comparativa | Comparar consumo entre setores, identificar setores com maior gasto, sugerir otimizações |

## 3. Processo Principal

### Fluxo do Usuário Administrador

O usuário acessa a aba "Relatórios" no menu lateral, visualiza o dashboard principal com quatro abas disponíveis. Pode navegar entre as abas para acessar diferentes tipos de relatórios, aplicar filtros específicos em cada relatório, e exportar dados relevantes em PDF. O sistema permite análise detalhada de estoque, histórico de manutenções, previsões de compra e distribuição por setores.

### Fluxo do Usuário Padrão

Similar ao administrador, mas com acesso limitado à exportação PDF e algumas funcionalidades avançadas de análise.

```mermaid
graph TD
    A[Página Inicial] --> B[Aba Relatórios]
    B --> C[Relatório de Toners]
    B --> D[Histórico de Manutenção]
    B --> E[Previsão de Compra]
    B --> F[Relatório por Setor]
    
    C --> C1[Filtrar por Modelo]
    C --> C2[Ver Alertas de Estoque]
    
    D --> D1[Selecionar Impressora]
    D1 --> D2[Ver Timeline]
    D2 --> D3[Analisar Custos]
    
    E --> E1[Análise de Consumo]
    E1 --> E2[Projeção 6 meses]
    E1 --> E3[Projeção 1 ano]
    E2 --> E4[Exportar PDF]
    E3 --> E4
    
    F --> F1[Filtrar por Setor]
    F1 --> F2[Ver Consumo por Impressora]
    F2 --> F3[Análise Comparativa]
```

## 4. Design da Interface do Usuário

### 4.1 Estilo de Design

- **Cores primárias**: Azul (#3B82F6) para elementos principais, Verde (#10B981) para indicadores positivos
- **Cores secundárias**: Laranja (#F59E0B) para alertas, Vermelho (#EF4444) para críticos
- **Estilo de botões**: Arredondados com sombra sutil, efeito hover suave
- **Fonte**: Inter, tamanhos 14px (corpo), 16px (subtítulos), 20px (títulos)
- **Layout**: Design baseado em cards com navegação por abas, sidebar fixa
- **Ícones**: Lucide React para consistência, estilo outline

### 4.2 Visão Geral do Design das Páginas

| Nome da Página | Nome do Módulo | Elementos da UI |
|----------------|----------------|-----------------|
| Página de Relatórios | Navegação por Abas | Tabs horizontais com ícones, cores distintas para cada aba, indicadores de dados carregados |
| Relatório de Toners | Cards de Inventário | Cards com informações de estoque, badges coloridos para status, barras de progresso para níveis |
| Relatório de Toners | Filtros | Dropdown para modelos, input de busca, toggle para mostrar apenas alertas |
| Histórico de Manutenção | Seletor de Impressora | Combobox com busca, informações da impressora selecionada, filtros de data |
| Histórico de Manutenção | Timeline | Cards cronológicos, badges de status, gráficos de custo, tabela de empresas |
| Previsão de Compra | Gráficos Preditivos | Gráficos de linha para tendências, cards com projeções numéricas, alertas visuais |
| Previsão de Compra | Exportação | Botão de exportação PDF destacado, opções de período, preview dos dados |
| Relatório por Setor | Tabela de Impressoras | Tabela responsiva com filtros, indicadores de consumo, badges de status |
| Relatório por Setor | Gráficos Comparativos | Gráficos de barras para comparação entre setores, métricas de eficiência |

### 4.3 Responsividade

O sistema é desktop-first com adaptação para tablets. Em dispositivos móveis, as tabelas se transformam em cards empilháveis, os gráficos se ajustam automaticamente, e a navegação por abas se torna um dropdown. Otimização para touch em elementos interativos como filtros e botões de exportação.