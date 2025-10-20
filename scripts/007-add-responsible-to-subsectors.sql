-- Adicionar coluna responsible à tabela subsectors
ALTER TABLE subsectors ADD COLUMN responsible TEXT;

-- Comentário: Campo opcional para armazenar o nome do responsável pelo subsetor