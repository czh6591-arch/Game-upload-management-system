import sqlite3
import os
from flask import g

DATABASE_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), '..', 'database', 'games.db')
SCHEMA_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), '..', 'database', 'schema.sql')

def get_db_connection():
    if 'db' not in g:
        g.db = sqlite3.connect(DATABASE_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db

def close_db_connection(e=None):
    db = g.pop('db', None)
    if db is not None:
        db.close()

def init_db():
    if not os.path.exists(os.path.dirname(DATABASE_PATH)):
        os.makedirs(os.path.dirname(DATABASE_PATH))
    
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()
    
    # 执行schema.sql文件
    with open(SCHEMA_PATH, 'r', encoding='utf-8') as f:
        schema = f.read()
        cursor.executescript(schema)
    
    conn.commit()
    conn.close()
    
    # 更新默认账户的密码为哈希值
    from werkzeug.security import generate_password_hash
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()
    
    # 更新admin密码
    cursor.execute(
        'UPDATE users SET password = ? WHERE username = ?',
        (generate_password_hash('admin123'), 'admin')
    )
    
    # 更新user密码
    cursor.execute(
        'UPDATE users SET password = ? WHERE username = ?',
        (generate_password_hash('user123'), 'user')
    )
    
    conn.commit()
    conn.close()

def init_app(app):
    app.teardown_appcontext(close_db_connection)
    
    # 检查数据库是否存在，不存在则初始化
    if not os.path.exists(DATABASE_PATH):
        with app.app_context():
            init_db()
