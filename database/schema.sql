-- 游戏上传管理系统数据库架构

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 游戏表（已审核通过的游戏）
CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    description TEXT,
    cover_image TEXT,
    game_file TEXT,
    status TEXT NOT NULL DEFAULT 'published',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 申请表（游戏上传申请）
CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    game_name TEXT NOT NULL,
    game_type TEXT NOT NULL,
    game_description TEXT,
    cover_image TEXT,
    game_file TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    rejection_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_by INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- 创建默认管理员账户（用户名: admin, 密码: admin123）
-- 密码将在应用启动时使用 werkzeug.security.generate_password_hash 进行哈希处理
INSERT INTO users (username, password, role) VALUES ('admin', 'admin123', 'admin')
ON CONFLICT(username) DO NOTHING;

-- 创建默认玩家账户（用户名: user, 密码: user123）
INSERT INTO users (username, password, role) VALUES ('user', 'user123', 'user')
ON CONFLICT(username) DO NOTHING;
