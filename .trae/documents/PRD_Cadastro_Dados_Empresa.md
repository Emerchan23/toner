# Documento de Requisitos do Produto - Cadastro de Dados da Empresa

## 1. Visão Geral do Produto
Sistema para cadastro e gerenciamento dos dados corporativos da empresa no módulo de configurações, com integração automática nos cabeçalhos dos relatórios PDF gerados pelo sistema SupraToner.

- **Objetivo Principal**: Permitir o cadastro centralizado dos dados da empresa e sua exibição padronizada em todos os relatórios gerados.
- **Usuários-alvo**: Administradores do sistema que precisam configurar as informações corporativas.
- **Valor de Mercado**: Profissionalização dos relatórios com identidade corporativa e conformidade legal.

## 2. Funcionalidades Principais

### 2.1 Papéis de Usuário
| Papel | Método de Registro | Permissões Principais |
|-------|-------------------|----------------------|
| Administrador | Acesso existente no sistema | Pode cadastrar, editar e visualizar dados da empresa |
| Usuário Comum | Acesso existente no sistema | Pode apenas visualizar dados da empresa (somente leitura) |

### 2.2 Módulo de Funcionalidades
Nossos requisitos consistem nas seguintes páginas principais:
1. **Página de Configurações**: nova aba "Dados da Empresa" com formulário de cadastro.
2. **Relatórios PDF**: cabeçalho personalizado com dados da empresa.

### 2.3 Detalhes das Páginas

| Nome da Página | Nome do Módulo | Descrição da Funcionalidade |
|----------------|----------------|----------------------------|
| Configurações | Aba Dados da Empresa | Cadastrar e editar nome da empresa, razão social, CNPJ e endereço completo. Validação de CNPJ. Salvamento automático. |
| Configurações | Visualização de Dados | Exibir dados cadastrados em formato de cartão informativo. Botão para editar informações. |
| Relatórios | Cabeçalho PDF | Integrar automaticamente dados da empresa no cabeçalho de todos os PDFs gerados. Layout profissional com logo e informações corporativas. |

## 3. Processo Principal

**Fluxo do Administrador:**
1. Acessa a aba "Configurações"
2. Seleciona a nova aba "Dados da Empresa"
3. Preenche o formulário com: Nome da Empresa, Razão Social, CNPJ, Endereço Completo
4. Valida e salva as informações
5. Os dados são automaticamente aplicados nos relatórios PDF

**Fluxo de Geração de Relatórios:**
1. Usuário acessa a aba "Relatórios"
2. Gera qualquer tipo de relatório PDF
3. O sistema automaticamente inclui os dados da empresa no cabeçalho
4. PDF é gerado com identidade corporativa

```mermaid
graph TD
  A[Página Configurações] --> B[Aba Dados da Empresa]
  B --> C[Formulário de Cadastro]
  C --> D[Validação de Dados]
  D --> E[Salvamento no Banco]
  E --> F[Confirmação de Sucesso]
  
  G[Página Relatórios] --> H[Geração de PDF]
  H --> I[Busca Dados da Empresa]
  I --> J[Aplicação no Cabeçalho]
  J --> K[PDF com Identidade Corporativa]
```

## 4. Design da Interface do Usuário

### 4.1 Estilo de Design
- **Cores Primárias**: Azul (#3B82F6) e cinza (#64748B)
- **Cores Secundárias**: Verde para sucesso (#10B981), vermelho para erros (#EF4444)
- **Estilo de Botões**: Arredondados com sombra sutil
- **Fonte**: Inter, tamanhos 14px (corpo), 16px (títulos), 12px (labels)
- **Layout**: Baseado em cards com espaçamento consistente
- **Ícones**: Lucide React com estilo minimalista

### 4.2 Visão Geral do Design das Páginas

| Nome da Página | Nome do Módulo | Elementos da UI |
|----------------|----------------|-----------------|
| Configurações | Aba Dados da Empresa | Card principal com formulário. Campos: Input para Nome (obrigatório), Input para Razão Social (obrigatório), Input para CNPJ com máscara e validação, Textarea para Endereço Completo. Botões: Salvar (azul), Cancelar (cinza). |
| Configurações | Card de Visualização | Card informativo mostrando dados cadastrados. Layout em duas colunas. Botão "Editar" no canto superior direito. Ícone de empresa no cabeçalho. |
| Relatórios | Cabeçalho PDF | Layout profissional com nome da empresa em destaque, razão social e CNPJ em linha secundária, endereço em fonte menor. Separador visual entre cabeçalho e conteúdo. |

### 4.3 Responsividade
O produto é desktop-first com adaptação para tablets. Formulários se ajustam em telas menores com campos empilhados verticalmente. Não há otimização específica para mobile devido ao contexto de uso corporativo.