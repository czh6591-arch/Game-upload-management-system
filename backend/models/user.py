import sqlite3
from werkzeug.security import generate_password_hash, check_password_hash
from database import get_db_connection

class User:
    def __init__(self, id=None, username=None, password=None, role='user', created_at=None):
        self.id = id
        self.username = username
        self.password = password
        self.role = role
        self.created_at = created_at
    
    def set_password(self, password):
        self.password = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password, password)
    
    def save(self):
        conn = get_db_connection()
        cursor = conn.cursor()
        
        if self.id is None:
            # 插入新用户
            cursor.execute(
                'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
                (self.username, self.password, self.role)
            )
            self.id = cursor.lastrowid
        else:
            # 更新现有用户
            cursor.execute(
                'UPDATE users SET username = ?, password = ?, role = ? WHERE id = ?',
                (self.username, self.password, self.role, self.id)
            )
        
        conn.commit()
        conn.close()
        return True
    
    @staticmethod
    def get_by_id(user_id):
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM users WHERE id = ?', (user_id,))
        row = cursor.fetchone()
        conn.close()
        
        if row:
            return User(
                id=row['id'],
                username=row['username'],
                password=row['password'],
                role=row['role'],
                created_at=row['created_at']
            )
        return None
    
    @staticmethod
    def get_by_username(username):
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM users WHERE username = ?', (username,))
        row = cursor.fetchone()
        conn.close()
        
        if row:
            return User(
                id=row['id'],
                username=row['username'],
                password=row['password'],
                role=row['role'],
                created_at=row['created_at']
            )
        return None
    
    @staticmethod
    def get_all():
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM users')
        rows = cursor.fetchall()
        conn.close()
        
        users = []
        for row in rows:
            users.append(User(
                id=row['id'],
                username=row['username'],
                password=row['password'],
                role=row['role'],
                created_at=row['created_at']
            ))
        return users
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'role': self.role,
            'created_at': self.created_at
        }
