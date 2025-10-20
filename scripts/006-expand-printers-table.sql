-- Migração para expandir a tabela de impressoras com campos adicionais
-- Script: 006-expand-printers-table.sql

-- Adicionar novos campos à tabela de impressoras
ALTER TABLE printers ADD COLUMN patrimonio TEXT;
ALTER TABLE printers ADD COLUMN tag TEXT;
ALTER TABLE printers ADD COLUMN location TEXT;
ALTER TABLE printers ADD COLUMN ip_address TEXT;
ALTER TABLE printers ADD COLUMN mac_address TEXT;
ALTER TABLE printers ADD COLUMN purchase_date TEXT;
ALTER TABLE printers ADD COLUMN warranty_expiry TEXT;
ALTER TABLE printers ADD COLUMN supplier TEXT;
ALTER TABLE printers ADD COLUMN cost REAL;
ALTER TABLE printers ADD COLUMN monthly_volume INTEGER;
ALTER TABLE printers ADD COLUMN counter_bw INTEGER DEFAULT 0;
ALTER TABLE printers ADD COLUMN counter_color INTEGER DEFAULT 0;
ALTER TABLE printers ADD COLUMN last_maintenance TEXT;
ALTER TABLE printers ADD COLUMN notes TEXT;

-- Criar índices para melhorar performance nos novos campos mais consultados
CREATE INDEX IF NOT EXISTS idx_printers_patrimonio ON printers(patrimonio);
CREATE INDEX IF NOT EXISTS idx_printers_tag ON printers(tag);
CREATE INDEX IF NOT EXISTS idx_printers_location ON printers(location);
CREATE INDEX IF NOT EXISTS idx_printers_ip_address ON printers(ip_address);
CREATE INDEX IF NOT EXISTS idx_printers_warranty_expiry ON printers(warranty_expiry);
CREATE INDEX IF NOT EXISTS idx_printers_last_maintenance ON printers(last_maintenance);

-- Comentários sobre os novos campos
-- patrimonio: Número do patrimônio da impressora para contr