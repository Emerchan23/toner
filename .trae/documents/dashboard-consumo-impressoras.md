# Dashboard - Métricas de Consumo de Toner por Impressora

## 1. Visão Geral do Produto

Sistema de métricas para identificar impressoras com maior e menor consumo de toner no dashboard principal do Sistema de Gestão de Toner. As métricas serão exibidas como cards informativos que permitem aos gestores identificar rapidamente padrões de consumo e otimizar o uso de recursos.

## 2. Funcionalidades Principais

### 2.1 Métricas de Consumo

**Impressora com Maior Consumo**
- Identificação automática da impressora que mais consome toner
- Exibição do nome da impressora e quantidade total consumida
- Período de análise configurável (último mês por padrão)
- Ícone indicativo de alto consumo

**Impressora com Menor Consumo**
- Identificação automática da impressora que menos consome toner
- Exibição do nome da impressora e quantidade total consumida
- Período de análise configurável (último mês por padrão)
- Ícone indicativo de baixo consumo

### 2.2 Detalhes das Funcionalidades

| Funcionalidade | Descrição | Dados Exibidos |
|----------------|-----------|----------------|
| **Card Maior Consumo** | Mostra a impressora com maior gasto de toner | Nome da impressora, quantidade consumida, ícone de alerta |
| **Card Menor Consumo** | Mostra a impressora com menor gasto de toner | Nome da impressora, quantidade consumida, ícone de economia |
| **Período de Análise** | Cálculo baseado nos últimos 30 dias | Data de início e fim do período |
| **Atualização Automática** | Dados atualizados em tempo real | Refresh automático dos dados |

## 3. Fluxo de Funcionamento

### 3.1 Processo de Cálculo

```mermaid
graph TD
    A[Dashboard Carregado] --> B[Buscar Movimentações]
    B --> C[Filtrar Saídas de Toner]
    C --> D[Agrupar por Impressora]
    D --> E[Calcular Total por Impressora]
    E --> F[Identificar Maior Consumo]
    E --> G[Identificar Menor Consumo]
    F --> H[Exibir Card Maior]
    G --> I[Exibir Card Menor]
```

### 3.2 Fluxo de Dados

1. **Carregamento**: Dashboard solicita dados de consumo via API
2. **Processamento**: Sistema calcula consumo por impressora baseado em movimentações
3. **Identificação**: Determina impressoras com maior e menor consumo
4. **Exibição**: Mostra resultados em cards no dashboard

## 4. Design da Interface

### 4.1 Estilo Visual

**Cores Principais**
- Card Maior Consumo: Vermelho/Laranja (#ef4444 ou #f97316)
- Card Menor Consumo: Verde (#22c55e)
- Texto: Cores padrão do sistema
- Ícones: Lucide React icons

**Layout**
- Cards integrados na grade existente do dashboard
- Posicionamento após os cards atuais
- Responsivo para mobile e desktop
- Consistente com o design atual

### 4.2 Componentes da Interface

| Elemento | Descrição | Estilo |
|----------|-----------|--------|
| **Card Container** | Container principal do card | Classe Card padrão do sistema |
| **Ícone** | Ícone representativo do consumo | TrendingUp (maior), TrendingDown (menor) |
| **Título** | Nome da métrica | Fonte semibold, tamanho padrão |
| **Valor Principal** | Nome da impressora | Texto destacado, cor primária |
| **Valor Secundário** | Quantidade consumida | Texto menor, cor secundária |
| **Descrição** | Período de análise | Texto pequeno, cor muted |

### 4.3 Estados da Interface

**Estado Normal**
- Cards exibidos com dados atualizados
- Cores e ícones apropriados para cada métrica
- Informações completas visíveis

**Estado de Carregamento**
- Skeleton loading nos cards
- Texto "Carregando..." temporário

**Estado de Erro**
- Mensagem de erro discreta
- Opção de tentar novamente
- Cards mantêm estrutura visual

## 5. Responsividade

### 5.1 Breakpoints

**Desktop (≥1024px)**
- Cards em grade de 4 colunas (incluindo os novos)
- Informações completas visíveis
- Ícones em tamanho padrão

**Tablet (768px - 1023px)**
- Cards em grade de 2 colunas
- Texto ajustado para espaço menor
- Ícones mantêm proporção

**Mobile (≤767px)**
- Cards em coluna única
- Informações essenciais priorizadas
- Touch-friendly para interações futuras

### 5.2 Adaptações Mobile

- Texto reduzido mas legível
- Espaçamento otimizado para toque
- Scroll vertical suave
- Carregamento otimizado para conexões lentas