-- Criar tabela para relacionamento N:N entre impressoras e suprimentos
-- Isso permite que uma impressora colorida tenha múltiplas tintas
CREATE TABLE IF NOT EXISTS printer_supplies (
  id TEXT PRIMARY KEY,
  printer_id TEXT NOT NULL,
  supply_id TEXT NOT NULL,
  supply_level INTEGER NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (printer_id) REFERENCES printers(id) ON DELETE CASCADE,
  FOREIGN KEY (supply_id) REFERENCES supplies(id) ON DELETE CASCADE,
  UNIQUE(printer_id, supply_id)
);

-- Migrar dados existentes da tabela printers para printer_supplies
-- Apenas para impressoras que já têm supply_id definido
INSERT INTO printer_supplies (id, printer_id, supply_id, supply_level)
SELECT 
  'ps-' || substr(id, 1, 8) || '-' || substr(supply_id, 1, 8) as id,
  id as printer_id,
  supply_id,
  COALESCE(supply_level, 100) as supply_level
FROM printers 
WHERE supply_id IS NOT NULL AND supply_id != '';

-- Adicionar índices para melhorar performance
CREATE INDEX IF NOT EXISTS idx_printer_supplies_printer ON printer_supplies(printer_id);
CREATE INDEX IF NOT EXISTS idx_printer_supplies_supply ON printer_supplies(supply_id);

-- Comentário: 
-- A tabela printers mantém os campos supply_id e supply_level para compatibilidade
-- mas o novo sistema usará a tabela printer_supplies para múltiplos suprimentos