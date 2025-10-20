# Relatórios de Impressoras e Toners - Sistema de Gestão de Toner

## 1. Visão Geral do Produto

Sistema de relatórios avançados para monitoramento de impressoras e controle de estoque de toners, integrado à aba Relatórios existente. Permite visualização detalhada do status operacional das impressoras e disponibilidade de suprimentos com exportação em PDF.

- Soluciona a necessidade de controle eficiente do parque de impressoras e gestão de estoque de toners
- Destinado a administradores e gestores do sistema de impressão
- Facilita tomada de decisões baseada em dados precisos sobre equipamentos e suprimentos

## 2. Funcionalidades Principais

### 2.1 Papéis de Usuário

| Papel | Método de Acesso | Permissões Principais |
|-------|------------------|----------------------|
| Administrador | Login com credenciais admin | Acesso completo a todos os relatórios e exportação PDF |
| Usuário Autenticado | Login no sistema | Visualização de relatórios conforme permissões |

### 2.2 Módulos de Funcionalidades

Os relatórios serão integrados à página de Relatórios existente, adicionando:

1. **Relatório de Status de Impressoras**: análise de impressoras em produção vs estoque, filtros por setor/depósito
2. **Relatório de Estoque de Toners**: controle de suprimentos por modelo, visão consolidada do estoque
3. **Exportação PDF**: geração de documentos para todos os relatórios

### 2.3 Detalhes das Páginas

| Nome da Página | Módulo | Descrição da Funcionalidade |
|----------------|--------|----------------------------|
| Relatórios | Relatório de Impressoras | Exibir contadores de impressoras em produção e em estoque. Filtrar por setor/depósito. Listar impressoras com status detalhado. |
| Relatórios | Relatório de Toners | Mostrar estoque disponível por modelo de toner. Exibir visão geral consolidada. Filtrar por tipo/modelo de suprimento. |
| Relatórios | Exportação PDF | Gerar PDF dos relatórios de impressoras e toners. Incluir filtros aplicados e data de geração. |

## 3. Fluxo Principal de Uso

**Fluxo do Administrador:**
1. Acessa a aba Relatórios
2. Seleciona o tipo de relatório (Impressoras ou Toners)
3. Aplica filtros desejados (setor, depósito, modelo)
4. Visualiza dados em formato de tabela e gráficos
5. Exporta relatório em PDF quando necessário

```mermaid
graph TD
    A[Aba Relatórios] --> B[Relatório de Impressoras]
    A --> C[Relatório de Toners]
    B --> D[Filtros por Setor/Depósito]
    C --> E[Filtros por Modelo/Tipo]
    D --> F[Visualização de Dados]
    E --> F
    F --> G[Exportação PDF]
```

## 4. Design da Interface

### 4.1 Estilo de Design

- **Cores primárias**: Azul (#2563eb) e cinza (#64748b)
- **Cores secundárias**: Verde (#16a34a) para produção, laranja (#ea580c) para estoque
- **Estilo de botões**: Arredondados com sombra sutil
- **Fontes**: Inter, tamanhos 14px (corpo), 18px (títulos), 24px (cabeçalhos)
- **Layout**: Cards organizados em grid, navegação por abas
- **Ícones**: Lucide React para consistência visual

### 4.2 Visão Geral do Design das Páginas

| Nome da Página | Módulo | Elementos da UI |
|----------------|--------|-----------------|
| Relatórios | Relatório de Impressoras | Cards com contadores coloridos (produção/estoque). Filtros dropdown para setor/depósito. Tabela responsiva com status das impressoras. Botão de exportação PDF destacado. |
| Relatórios | Relatório de Toners | Cards de resumo por categoria de toner. Gráficos de barras para estoque por modelo. Filtros por tipo/modelo. Tabela detalhada com níveis de estoque. |
| Relatórios | Exportação PDF | Modal de configuração de exportação. Preview do relatório. Opções de filtros incluídos. Botão de download com ícone. |

### 4.3 Responsividade

Interface desktop-first com adaptação para tablets. Tabelas com scroll horizontal em telas menores. Cards empilhados verticalmente em dispositivos móveis.