-- Script para criar tabela de dados da empresa
-- Sistema de Gestão de Toner - Cadastro de Empresa

-- Criar tabela company
CREATE TABLE IF NOT EXISTS company (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  cnpj TEXT UNIQUE,
  address TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  responsible_name TEXT,
  responsible_email TEXT,
  responsible_phone TEXT,
  logo_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_company_cnpj ON company(cnpj);
CREATE INDEX IF NOT EXISTS idx_company_name ON company(name);

-- Criar trigger para atualizar updated_at automaticamente
CREATE TRIGGER IF NOT EXISTS update_company_updated_at
AFTER UPDATE ON company
FOR EACH ROW
BEGIN
  UPDATE company SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Inserir dados de exemplo (apenas se a tabela estiver vazia)
INSERT OR IGNORE INTO company (
  id,
  name,
  cnpj,
  address,
  city,
  state,
  zip_code,
  phone,
  email,
  website,
  responsible_name,
  responsible_email,
  responsible_phone
) VALUES (
  1,
  'Empresa Exemplo Ltda',
  '12.345.678/0001-90',
  'Rua das Flores, 123',
  'São Paulo',
  'SP',
  '01234-567',
  '(11) 1234-5678',
  'contato@empresa.com.br',
  'https://www.empresa.com.br',
  'João Silva',
  'joao.silva@empresa.com.br',
  '(11) 9876-5432'
);