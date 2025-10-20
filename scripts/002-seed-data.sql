-- Inserir Setores
INSERT INTO sectors (id, name, description) VALUES
  ('setor-1', 'Administrativo', 'Setor administrativo da empresa'),
  ('setor-2', 'Financeiro', 'Setor financeiro e contabilidade'),
  ('setor-3', 'TI', 'Tecnologia da Informação'),
  ('setor-4', 'RH', 'Recursos Humanos');

-- Inserir Subsetores
INSERT INTO subsectors (id, name, sector_id, description) VALUES
  ('sub-1', 'Diretoria', 'setor-1', 'Diretoria administrativa'),
  ('sub-2', 'Secretaria', 'setor-1', 'Secretaria geral'),
  ('sub-3', 'Contabilidade', 'setor-2', 'Departamento de contabilidade'),
  ('sub-4', 'Tesouraria', 'setor-2', 'Tesouraria e pagamentos'),
  ('sub-5', 'Suporte', 'setor-3', 'Suporte técnico'),
  ('sub-6', 'Desenvolvimento', 'setor-3', 'Desenvolvimento de sistemas'),
  ('sub-7', 'Recrutamento', 'setor-4', 'Recrutamento e seleção'),
  ('sub-8', 'Folha de Pagamento', 'setor-4', 'Processamento de folha');

-- Inserir Suprimentos
INSERT INTO supplies (id, name, type, color, brand, model, current_stock, min_stock, max_stock, unit_price) VALUES
  ('sup-1', 'Toner HP 85A Preto', 'toner', 'Preto', 'HP', 'CE285A', 15, 5, 30, 89.90),
  ('sup-2', 'Toner HP 78A Preto', 'toner', 'Preto', 'HP', 'CE278A', 8, 5, 25, 95.50),
  ('sup-3', 'Toner Samsung MLT-D104S', 'toner', 'Preto', 'Samsung', 'MLT-D104S', 12, 5, 20, 78.00),
  ('sup-4', 'Tinta Epson T664 Preto', 'tinta', 'Preto', 'Epson', 'T664120', 20, 8, 40, 45.90),
  ('sup-5', 'Tinta Epson T664 Ciano', 'tinta', 'Ciano', 'Epson', 'T664220', 18, 8, 40, 45.90),
  ('sup-6', 'Tinta Epson T664 Magenta', 'tinta', 'Magenta', 'Epson', 'T664320', 16, 8, 40, 45.90),
  ('sup-7', 'Tinta Epson T664 Amarelo', 'tinta', 'Amarelo', 'Epson', 'T664420', 19, 8, 40, 45.90),
  ('sup-8', 'Toner Brother TN-1060', 'toner', 'Preto', 'Brother', 'TN-1060', 3, 5, 15, 68.00),
  ('sup-9', 'Tinta HP 664 Preto', 'tinta', 'Preto', 'HP', '664', 25, 10, 50, 42.90),
  ('sup-10', 'Tinta HP 664 Colorido', 'tinta', 'Colorido', 'HP', '664', 22, 10, 50, 48.90);

-- Inserir Impressoras
INSERT INTO printers (id, brand, model, type, serial_number, sector_id, subsector_id, supply_id, supply_level, status) VALUES
  ('print-1', 'HP', 'LaserJet P1102w', 'laser', 'HP-LJ-001', 'setor-1', 'sub-1', 'sup-1', 75, 'ativa'),
  ('print-2', 'HP', 'LaserJet P1606dn', 'laser', 'HP-LJ-002', 'setor-1', 'sub-2', 'sup-2', 45, 'ativa'),
  ('print-3', 'Samsung', 'ML-1865W', 'laser', 'SAM-ML-001', 'setor-2', 'sub-3', 'sup-3', 90, 'ativa'),
  ('print-4', 'Epson', 'L3150', 'jato_tinta', 'EPS-L3-001', 'setor-2', 'sub-4', 'sup-4', 60, 'ativa'),
  ('print-5', 'Brother', 'HL-1212W', 'laser', 'BRO-HL-001', 'setor-3', 'sub-5', 'sup-8', 15, 'ativa'),
  ('print-6', 'Epson', 'L3110', 'jato_tinta', 'EPS-L3-002', 'setor-3', 'sub-6', 'sup-4', 80, 'ativa'),
  ('print-7', 'HP', 'DeskJet 2774', 'jato_tinta', 'HP-DJ-001', 'setor-4', 'sub-7', 'sup-9', 55, 'ativa'),
  ('print-8', 'HP', 'LaserJet P1102w', 'laser', 'HP-LJ-003', 'setor-4', 'sub-8', 'sup-1', 30, 'ativa');

-- Inserir Movimentações (Histórico)
INSERT INTO movements (id, type, supply_id, supply_type, printer_id, sector_id, subsector_id, quantity, responsible, notes, movement_date) VALUES
  ('mov-1', 'entrada', 'sup-1', 'toner', NULL, 'setor-1', NULL, 20, 'João Silva', 'Compra mensal', '2025-01-15'),
  ('mov-2', 'saida', 'sup-1', 'toner', 'print-1', 'setor-1', 'sub-1', 1, 'Maria Santos', 'Substituição de toner', '2025-01-20'),
  ('mov-3', 'entrada', 'sup-4', 'tinta', NULL, 'setor-2', NULL, 30, 'João Silva', 'Compra mensal', '2025-01-15'),
  ('mov-4', 'saida', 'sup-4', 'tinta', 'print-4', 'setor-2', 'sub-4', 2, 'Carlos Oliveira', 'Recarga de tinta', '2025-01-22'),
  ('mov-5', 'saida', 'sup-8', 'toner', 'print-5', 'setor-3', 'sub-5', 1, 'Ana Costa', 'Toner acabando', '2025-02-01'),
  ('mov-6', 'entrada', 'sup-2', 'toner', NULL, 'setor-1', NULL, 15, 'João Silva', 'Reposição de estoque', '2025-02-05'),
  ('mov-7', 'saida', 'sup-2', 'toner', 'print-2', 'setor-1', 'sub-2', 1, 'Maria Santos', 'Manutenção preventiva', '2025-02-10'),
  ('mov-8', 'entrada', 'sup-9', 'tinta', NULL, 'setor-4', NULL, 25, 'João Silva', 'Compra trimestral', '2025-02-12'),
  ('mov-9', 'saida', 'sup-9', 'tinta', 'print-7', 'setor-4', 'sub-7', 1, 'Pedro Lima', 'Troca de cartucho', '2025-02-15'),
  ('mov-10', 'saida', 'sup-1', 'toner', 'print-8', 'setor-4', 'sub-8', 1, 'Pedro Lima', 'Toner vazio', '2025-03-01');
