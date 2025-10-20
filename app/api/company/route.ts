import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

interface Company {
  id?: number
  name: string
  cnpj?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  website?: string
  responsible_name?: string
  responsible_email?: string
  responsible_phone?: string
  logo_url?: string
  created_at?: string
  updated_at?: string
}

// GET - Buscar dados da empresa
export async function GET() {
  try {
    const db = await getDb()
    const companies = await db.findAll('company')
    
    // Retornar a primeira empresa (assumindo que só há uma)
    const company = companies.length > 0 ? companies[0] : null
    
    return NextResponse.json({
      success: true,
      company
    })
  } catch (error) {
    console.error('Erro ao buscar dados da empresa:', error)
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// POST - Criar nova empresa
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validação básica
    if (!body.name || body.name.trim() === '') {
      return NextResponse.json(
        { success: false, error: 'Nome da empresa é obrigatório' },
        { status: 400 }
      )
    }

    // Validar CNPJ se fornecido
    if (body.cnpj && !isValidCNPJ(body.cnpj)) {
      return NextResponse.json(
        { success: false, error: 'CNPJ inválido' },
        { status: 400 }
      )
    }

    // Validar email se fornecido
    if (body.email && !isValidEmail(body.email)) {
      return NextResponse.json(
        { success: false, error: 'Email inválido' },
        { status: 400 }
      )
    }

    if (body.responsible_email && !isValidEmail(body.responsible_email)) {
      return NextResponse.json(
        { success: false, error: 'Email do responsável inválido' },
        { status: 400 }
      )
    }

    const db = await getDb()
    
    // Verificar se já existe uma empresa
    const existingCompanies = await db.findAll('company')
    if (existingCompanies.length > 0) {
      return NextResponse.json(
        { success: false, error: 'Já existe uma empresa cadastrada. Use PUT para atualizar.' },
        { status: 400 }
      )
    }

    const companyData: Company = {
      name: body.name.trim(),
      cnpj: body.cnpj?.trim() || null,
      address: body.address?.trim() || null,
      city: body.city?.trim() || null,
      state: body.state?.trim() || null,
      zip_code: body.zip_code?.trim() || null,
      phone: body.phone?.trim() || null,
      email: body.email?.trim() || null,
      website: body.website?.trim() || null,
      responsible_name: body.responsible_name?.trim() || null,
      responsible_email: body.responsible_email?.trim() || null,
      responsible_phone: body.responsible_phone?.trim() || null,
      logo_url: body.logo_url?.trim() || null
    }

    const newCompany = await db.insert('company', companyData)

    return NextResponse.json({
      success: true,
      message: 'Empresa criada com sucesso',
      company: newCompany
    }, { status: 201 })

  } catch (error) {
    console.error('Erro ao criar empresa:', error)
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// PUT - Atualizar dados da empresa
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validação básica
    if (!body.name || body.name.trim() === '') {
      return NextResponse.json(
        { success: false, error: 'Nome da empresa é obrigatório' },
        { status: 400 }
      )
    }

    // Validar CNPJ se fornecido
    if (body.cnpj && !isValidCNPJ(body.cnpj)) {
      return NextResponse.json(
        { success: false, error: 'CNPJ inválido' },
        { status: 400 }
      )
    }

    // Validar email se fornecido
    if (body.email && !isValidEmail(body.email)) {
      return NextResponse.json(
        { success: false, error: 'Email inválido' },
        { status: 400 }
      )
    }

    if (body.responsible_email && !isValidEmail(body.responsible_email)) {
      return NextResponse.json(
        { success: false, error: 'Email do responsável inválido' },
        { status: 400 }
      )
    }

    const db = await getDb()
    
    // Buscar empresa existente
    const existingCompanies = await db.findAll('company')
    if (existingCompanies.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Nenhuma empresa encontrada para atualizar' },
        { status: 404 }
      )
    }

    const existingCompany = existingCompanies[0]

    const updateData: Partial<Company> = {
      name: body.name.trim(),
      cnpj: body.cnpj?.trim() || null,
      address: body.address?.trim() || null,
      city: body.city?.trim() || null,
      state: body.state?.trim() || null,
      zip_code: body.zip_code?.trim() || null,
      phone: body.phone?.trim() || null,
      email: body.email?.trim() || null,
      website: body.website?.trim() || null,
      responsible_name: body.responsible_name?.trim() || null,
      responsible_email: body.responsible_email?.trim() || null,
      responsible_phone: body.responsible_phone?.trim() || null,
      logo_url: body.logo_url?.trim() || null
    }

    const updatedCompany = await db.update('company', existingCompany.id, updateData)

    return NextResponse.json({
      success: true,
      message: 'Empresa atualizada com sucesso',
      company: updatedCompany
    })

  } catch (error) {
    console.error('Erro ao atualizar empresa:', error)
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// Função para validar CNPJ
function isValidCNPJ(cnpj: string): boolean {
  // Remove caracteres não numéricos
  const cleanCNPJ = cnpj.replace(/[^\d]/g, '')
  
  // Verifica se tem 14 dígitos
  if (cleanCNPJ.length !== 14) return false
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1+$/.test(cleanCNPJ)) return false
  
  // Validação dos dígitos verificadores
  let sum = 0
  let weight = 5
  
  // Primeiro dígito verificador
  for (let i = 0; i < 12; i++) {
    sum += parseInt(cleanCNPJ[i]) * weight
    weight = weight === 2 ? 9 : weight - 1
  }
  
  let remainder = sum % 11
  const firstDigit = remainder < 2 ? 0 : 11 - remainder
  
  if (parseInt(cleanCNPJ[12]) !== firstDigit) return false
  
  // Segundo dígito verificador
  sum = 0
  weight = 6
  
  for (let i = 0; i < 13; i++) {
    sum += parseInt(cleanCNPJ[i]) * weight
    weight = weight === 2 ? 9 : weight - 1
  }
  
  remainder = sum % 11
  const secondDigit = remainder < 2 ? 0 : 11 - remainder
  
  return parseInt(cleanCNPJ[13]) === secondDigit
}

// Função para validar email
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}