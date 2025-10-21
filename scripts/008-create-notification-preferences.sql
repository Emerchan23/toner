-- Criar tabela para preferências de notificação por usuário
-- Sistema simplificado para 2 usuários com configurações básicas on/off

CREATE TABLE IF NOT EXISTS user_notification_preferences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    notification_type TEXT NOT NULL,
    enabled BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, notification_type)
);

-- Adicionar coluna de prioridade na tabela de notificações existente (se não existir)
ALTER TABLE notifications ADD COLUMN priority TEXT DEFAULT 'normal';

-- Inserir configurações padrão para os tipos de notificação existentes
-- Assumindo que temos pelo menos 2 usuários no sistema
INSERT OR IGNORE INTO user_notification_preferences (user_id, notification_type, enabled) 
SELECT DISTINCT 
    u.id as user_id,
    'low_toner_stock' as notification_type,
    1 as enabled
FROM users u;

INSERT OR IGNORE INTO user_notification_preferences (user_id, notification_type, enabled) 
SELECT DISTINCT 
    u.id as user_id,
    'low_ink_stock' as notification_type,
    1 as enabled
FROM users u;

INSERT OR IGNORE INTO user_notification_preferences (user_id, notification_type, enabled) 
SELECT DISTINCT 
    u.id as user_id,
    'low_supply_stock' as notification_type,
    1 as enabled
FROM users u;

INSERT OR IGNORE INTO user_notification_preferences (user_id, notification_type, enabled) 
SELECT DISTINCT 
    u.id as user_id,
    'damaged_printer' as notification_type,
    1 as enabled
FROM users u;

INSERT OR IGNORE INTO user_notification_preferences (user_id, notification_type, enabled) 
SELECT DISTINCT 
    u.id as user_id,
    'high_consumption' as notification_type,
    0 as enabled  -- Desabilitado por padrão (não crítico)
FROM users u;

INSERT OR IGNORE INTO user_notification_preferences (user_id, notification_type, enabled) 
SELECT DISTINCT 
    u.id as user_id,
    'low_printer_stock' as notification_type,
    1 as enabled
FROM users u;

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_user_notification_preferences_user_id 
ON user_notification_preferences(user_id);

CREATE INDEX IF NOT EXISTS idx_user_notification_preferences_type 
ON user_notification_preferences(notification_type);

-- Criar trigger para atualizar updated_at automaticamente
CREATE TRIGGER IF NOT EXISTS update_notification_preferences_timestamp 
AFTER UPDATE ON user_notification_preferences
BEGIN
    UPDATE user_notification_preferences 
    SET updated_at = CURRENT_TIMESTAMP 
    WHERE id = NEW.id;
END;