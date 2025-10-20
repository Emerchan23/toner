# Sistema de Histórico de Manutenção para Impressoras

## 1. Visão Geral do Produto

Sistema de rastreamento e gerenciamento do histórico de manutenção para impressoras, permitindo registrar problemas, acompanhar status de reparo e controlar custos de manutenção.

- O sistema resolve a necessidade de controle e rastreabilidade das manutenções realizadas em cada impressora, facilitando o gerenciamento de custos e a tomada de decisões sobre substituição de equipamentos.
- Destinado aos gestores de TI e técnicos responsáveis pela manutenção dos equipamentos de impressão da organização.

## 2. Funcionalidades Principais

### 2.1 Papéis de Usuário

| Papel | Método de Registro | Permissões Principais |
|-------|-------------------|----------------------|
| Usuário Padrão | Acesso direto ao sistema | Pode visualizar histórico de manutenção e adicionar novos registros |
| Administrador | Acesso completo | Pode editar, excluir registros e gerenciar todas as funcionalidades |

### 2.2 Módulo de Funcionalidades

Nossos requisitos do sistema de manutenção consistem nas seguintes páginas principais:

1. **Página de Impressoras**: listagem de impressoras, acesso ao histórico de manutenção, botão para adicionar nova manutenção.
2. **Modal de Histórico de Manutenção**: visualização completa do histórico, formulário para nova manutenção, edição de registros existentes.
3. **Formulário de Manutenção**: campos para registro de nova manutenção, validação de dados, formatação de moeda.

### 2.3 Detalhes das Páginas

| Nome da Página | Nome do Módulo | Descrição da Funcionalidade |
|----------------|----------------|----------------------------|
| Página de Impressoras | Lista de Impressoras | Exibir impressoras existentes com botão "Histórico de Manutenção" para cada equipamento |
| Página de Impressoras | Botão de Ação | Adicionar botão "Ver Histórico" que abre modal com histórico completo da impressora selecionada |
| Modal de Histórico | Visualização de Registros | Listar todos os registros de manutenção em ordem cronológica (mais recente primeiro) com data, descrição, status, valor e empresa |
| Modal de Histórico | Formulário de Nova Manutenção | Permitir adicionar novo registro com campos: data do problema, descrição, status, valor (opcional), empresa responsável |
| Modal de Histórico | Edição de Registros | Permitir editar registros existentes com os mesmos campos do formulário de criação |
| Modal de Histórico | Exclusão de Registros | Permitir excluir registros de manutenção com confirmação |
| Formulário de Manutenção | Campo Data | Seletor de data para registrar quando o problema foi identificado |
| Formulário de Manutenção | Campo Descrição | Campo de texto para descrever detalhadamente o problema encontrado |
| Formulário de Manutenção | Campo Status | Dropdown com opções: "Pendente", "Em andamento", "Consertado" |
| Formulário de Manutenção | Campo Valor | Campo opcional com formatação de moeda brasileira (R$ 25.325,36) |
| Formulário de Manutenção | Campo Empresa | Campo de texto livre para digitar o nome da empresa que realizou o reparo |

## 3. Processo Principal

**Fluxo Principal do Usuário:**

1. O usuário acessa a aba "Impressoras"
2. Seleciona uma impressora específica e clica em "Ver Histórico"
3. Visualiza o histórico completo de manutenções da impressora
4. Pode adicionar nova manutenção clicando em "Nova Manutenção"
5. Preenche os campos obrigatórios (data, descrição, status) e opcionais (valor, empresa)
6. Salva o registro que é adicionado ao histórico
7. Pode editar registros existentes clicando no botão "Editar"
8. Pode excluir registros com confirmação

```mermaid
graph TD
    A[Página Impressoras] --> B[Selecionar Impressora]
    B --> C[Clicar "Ver Histórico"]
    C --> D[Modal Histórico de Manutenção]
    D --> E[Visualizar Registros Existentes]
    D --> F[Adicionar Nova Manutenção]
    F --> G[Preencher Formulário]
    G --> H[Salvar Registro]
    H --> D
    D --> I[Editar Registro Existente]
    I --> J[Atualizar Dados]
    J --> D
    D --> K[Excluir Registro]
    K --> L[Confirmar Exclusão]
    L --> D
```

## 4. Design da Interface do Usuário

### 4.1 Estilo de Design

- **Cores primárias**: Azul (#3B82F6) para ações principais, Verde (#10B981) para status "Consertado"
- **Cores secundárias**: Amarelo (#F59E0B) para "Em andamento", Vermelho (#EF4444) para "Pendente"
- **Estilo de botões**: Botões arredondados com sombra sutil
- **Fonte**: Inter ou system font, tamanhos 14px para texto normal, 16px para títulos
- **Layout**: Design baseado em cards com navegação superior
- **Ícones**: Lucide React icons para consistência visual

### 4.2 Visão Geral do Design das Páginas

| Nome da Página | Nome do Módulo | Elementos da UI |
|----------------|----------------|-----------------|
| Página de Impressoras | Botão Histórico | Botão secundário com ícone de histórico, posicionado na coluna de ações da tabela |
| Modal de Histórico | Cabeçalho | Título "Histórico de Manutenção - [Nome da Impressora]", botão fechar (X) |
| Modal de Histórico | Lista de Registros | Cards com data, descrição, badge de status colorido, valor formatado, nome da empresa |
| Modal de Histórico | Botão Nova Manutenção | Botão primário azul com ícone de "+" posicionado no topo direito |
| Formulário de Manutenção | Campos de Entrada | Labels claros, campos com bordas arredondadas, validação visual em tempo real |
| Formulário de Manutenção | Campo Valor | Input com máscara de moeda brasileira, formatação automática durante digitação |
| Formulário de Manutenção | Dropdown Status | Select estilizado com cores correspondentes aos status |
| Formulário de Manutenção | Botões de Ação | "Salvar" (primário azul), "Cancelar" (secundário cinza) |

### 4.3 Responsividade

O sistema é desktop-first com adaptação para tablets. Em dispositivos móveis, o modal ocupará toda a tela para melhor usabilidade. Os cards de histórico se empilham verticalmente em telas menores, mantendo a legibilidade de todas as informações.