-- Script para criar tabelas de autenticação e notificações
-- Sistema de Gestão de Toner - Notificações Internas

-- Tabela de Usuários
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('admin', 'user')),
    active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices para tabela users
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(active);

-- Tabela de Notificações
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    is_read BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    metadata TEXT, -- JSON string para dados extras
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Índices para tabela notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- Tabela de Configurações de Usuário
CREATE TABLE IF NOT EXISTS user_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, setting_key)
);

-- Índices para tabela user_settings
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_user_settings_key ON user_settings(setting_key);

-- Tabela de Configurações de Notificações
CREATE TABLE IF NOT EXISTS notification_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    notification_type VARCHAR(50) UNIQUE NOT NULL,
    threshold_value INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT 1,
    check_frequency VARCHAR(20) DEFAULT 'hourly',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices para tabela notification_settings
CREATE INDEX IF NOT EXISTS idx_notification_settings_type ON notification_settings(notification_type);
CREATE INDEX IF NOT EXISTS idx_notification_settings_active ON notification_settings(is_active);

-- Inserir usuário admin padrão (senha: admin123)
INSERT OR IGNORE INTO users (username, email, password_hash, role) 
VALUES ('admin', 'admin@sistema.local', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

-- Inserir configurações padrão de notificações
INSERT OR IGNORE INTO notification_settings (notification_type, threshold_value, is_active, check_frequency) VALUES
('damaged_printers', 1, 1, 'realtime'),
('high_consumption', 80, 1, 'daily'),
('low_printer_stock', 5, 1, 'hourly'),
('low_toner_stock', 10, 1, 'hourly'),
('low_ink_stock', 10, 1, 'hourly');

-- Inserir algumas notificações de exemplo para o admin
INSERT OR IGNORE INTO notifications (user_id, type, title, message, priority) VALUES
(1, 'low_toner_stock', 'Estoque Baixo de Toner', 'Toner HP CF280A está com estoque baixo (3 unidades restantes)', 'high'),
(1, 'damaged_printers', 'Impressora com Problema', 'Impressora HP LaserJet Pro M404n apresenta erro de papel', 'critical');