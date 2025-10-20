/**
 * Formata um valor numérico para moeda brasileira (R$)
 * @param value - Valor numérico a ser formatado
 * @returns String formatada como moeda brasileira (ex: R$ 25.325,36)
 */
export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) {
    return 'R$ 0,00'
  }

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/**
 * Converte uma string de moeda brasileira para número
 * @param currencyString - String no formato "R$ 25.325,36" ou "25.325,36"
 * @returns Número correspondente ou null se inválido
 */
export function parseCurrency(currencyString: string): number | null {
  if (!currencyString || typeof currencyString !== 'string') {
    return null
  }

  // Remove símbolos de moeda e espaços
  const cleanString = currencyString
    .replace(/R\$\s?/g, '')
    .replace(/\s/g, '')
    .trim()

  if (!cleanString) {
    return null
  }

  // Converte formato brasileiro (25.325,36) para formato americano (25325.36)
  const normalizedString = cleanString
    .replace(/\./g, '') // Remove pontos (separadores de milhares)
    .replace(/,/g, '.') // Substitui vírgula por ponto (separador decimal)

  const number = parseFloat(normalizedString)
  
  return isNaN(number) ? null : number
}

/**
 * Valida se uma string representa um valor monetário válido
 * @param currencyString - String a ser validada
 * @returns true se válida, false caso contrário
 */
export function isValidCurrency(currencyString: string): boolean {
  const parsed = parseCurrency(currencyString)
  return parsed !== null && parsed >= 0
}

/**
 * Formata um input de moeda em tempo real
 * @param value - Valor atual do input
 * @returns Valor formatado para exibição no input
 */
export function formatCurrencyInput(value: string): string {
  // Remove tudo que não é dígito
  const digits = value.replace(/\D/g, '')
  
  if (!digits) {
    return ''
  }

  // Converte para número (centavos)
  const number = parseInt(digits, 10) / 100

  // Formata como moeda brasileira
  return formatCurrency(number)
}