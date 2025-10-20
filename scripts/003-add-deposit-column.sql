-- Adicionar coluna is_deposit na tabela sectors
ALTER TABLE sectors ADD COLUMN is_deposit BOOLEAN NOT NULL DEFAULT FALSE;

-- Atualizar alguns setores existentes como exemplo (opcional)
-- UPDATE sectors SET is_deposit = TRUE WHERE name = 'Depósito' OR name LIKE '%Depósito%';