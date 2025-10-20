-- Criar tabela para histórico de manutenção das impressoras
CREATE TABLE IF NOT EXISTS maintenance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    printer_id INTEGER NOT NULL,
    problem_date TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Pendente', 'Em andamento', 'Consertado')),
    cost REAL,
    company_name TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (printer_id) REFERENCES printers (id) ON DELETE CASCADE
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_maintenance_printer_id ON maintenance_records(printer_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_records(status);
CREATE INDEX IF NOT EXISTS idx_maintenance_problem_date ON maintenance_records(problem_date);

-- Trigger para atualizar updated_at automaticamente
CREATE TRIGGER IF NOT EXISTS update_maintenance_records_updated_at
    AFTER UPDATE ON maintenance_records
    FOR EACH ROW
BEGIN
    UPDATE maintenance_records 
    SET updated_at = datetime('now', 'localtime')
    WHERE id = NEW.id;
END;

-- Inserir alguns dados de exemplo para teste
INSERT OR IGNORE INTO maintenance_records (printer_id, problem_date, description, status, cost, company_name) VALUES
(1, '2024-01-15', 'Problema no toner - impressão com falhas', 'Consertado', 150.50, 'TechFix Ltda'),
(1, '2024-02-20', 'Atolamento de papel frequente', 'Consertado', 85.00, 'Manutenção Express'),
(2, '2024-03-10', 'Impressora não liga', 'Em andamento', NULL, 'TechFix Ltda'),
(3, '2024-03-15', 'Qualidade de impressão ruim', 'Pendente', NULL, NULL);