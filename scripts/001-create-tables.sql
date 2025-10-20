-- Tabela de Suprimentos (Toners e Tintas)
CREATE TABLE IF NOT EXISTS supplies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('toner', 'tinta')),
  color TEXT,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  current_stock INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 0,
  max_stock INTEGER NOT NULL DEFAULT 0,
  unit_price REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Tabela de Setores
CREATE TABLE IF NOT EXISTS sectors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Tabela de Subsetores
CREATE TABLE IF NOT EXISTS subsectors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sector_id TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (sector_id) REFERENCES sectors(id) ON DELETE CASCADE
);

-- Tabela de Impressoras
CREATE TABLE IF NOT EXISTS printers (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('laser', 'jato_tinta')),
  serial_number TEXT UNIQUE,
  sector_id TEXT NOT NULL,
  subsector_id TEXT,
  supply_id TEXT,
  supply_level INTEGER DEFAULT 100,
  status TEXT NOT NULL DEFAULT 'ativa' CHECK(status IN ('ativa', 'inativa', 'manutencao', 'substituida')),
  replaced_by TEXT,
  replacement_reason TEXT,
  replacement_date TEXT,
  replacement_notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (sector_id) REFERENCES sectors(id),
  FOREIGN KEY (subsector_id) REFERENCES subsectors(id),
  FOREIGN KEY (supply_id) REFERENCES supplies(id),
  FOREIGN KEY (replaced_by) REFERENCES printers(id)
);

-- Tabela de Movimentações (Entradas e Saídas)
CREATE TABLE IF NOT EXISTS movements (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK(type IN ('entrada', 'saida')),
  supply_id TEXT NOT NULL,
  supply_type TEXT NOT NULL CHECK(supply_type IN ('toner', 'tinta')),
  printer_id TEXT,
  sector_id TEXT NOT NULL,
  subsector_id TEXT,
  quantity INTEGER NOT NULL,
  responsible TEXT NOT NULL,
  notes TEXT,
  movement_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (supply_id) REFERENCES supplies(id),
  FOREIGN KEY (printer_id) REFERENCES printers(id),
  FOREIGN KEY (sector_id) REFERENCES sectors(id),
  FOREIGN KEY (subsector_id) REFERENCES subsectors(id)
);

-- Tabela de Histórico de Substituições
CREATE TABLE IF NOT EXISTS replacements (
  id TEXT PRIMARY KEY,
  old_printer_id TEXT NOT NULL,
  new_printer_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  notes TEXT,
  replacement_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (old_printer_id) REFERENCES printers(id),
  FOREIGN KEY (new_printer_id) REFERENCES printers(id)
);

-- Índices para melhorar performance
CREATE INDEX IF NOT EXISTS idx_supplies_type ON supplies(type);
CREATE INDEX IF NOT EXISTS idx_supplies_stock ON supplies(current_stock);
CREATE INDEX IF NOT EXISTS idx_subsectors_sector ON subsectors(sector_id);
CREATE INDEX IF NOT EXISTS idx_printers_sector ON printers(sector_id);
CREATE INDEX IF NOT EXISTS idx_printers_subsector ON printers(subsector_id);
CREATE INDEX IF NOT EXISTS idx_printers_supply ON printers(supply_id);
CREATE INDEX IF NOT EXISTS idx_printers_status ON printers(status);
CREATE INDEX IF NOT EXISTS idx_movements_supply ON movements(supply_id);
CREATE INDEX IF NOT EXISTS idx_movements_printer ON movements(printer_id);
CREATE INDEX IF NOT EXISTS idx_movements_date ON movements(movement_date);
CREATE INDEX IF NOT EXISTS idx_movements_type ON movements(type);
