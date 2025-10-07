CREATE TABLE password_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    min_length INTEGER DEFAULT 14,
    require_alpha BOOLEAN DEFAULT true,
    require_numeric BOOLEAN DEFAULT true,
    require_special BOOLEAN DEFAULT true,
    min_alpha INTEGER DEFAULT 2,
    min_numeric INTEGER DEFAULT 2,
    min_special INTEGER DEFAULT 2,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(255)
);