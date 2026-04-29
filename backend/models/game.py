import sqlite3
from datetime import datetime
from database import get_db_connection

class Game:
    def __init__(self, id=None, name=None, type=None, description=None, 
                 cover_image=None, game_file=None, status='published', 
                 created_at=None, updated_at=None):
        self.id = id
        self.name = name
        self.type = type
        self.description = description
        self.cover_image = cover_image
        self.game_file = game_file
        self.status = status
        self.created_at = created_at
        self.updated_at = updated_at
    
    def save(self):
        conn = get_db_connection()
        cursor = conn.cursor()
        current_time = datetime.now().isoformat()
        
        if self.id is None:
            # 插入新游戏
            cursor.execute(
                '''INSERT INTO games (name, type, description, cover_image, game_file, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
                (self.name, self.type, self.description, self.cover_image, 
                 self.game_file, self.status, current_time, current_time)
            )
            self.id = cursor.lastrowid
            self.created_at = current_time
        else:
            # 更新现有游戏
            cursor.execute(
                '''UPDATE games SET name = ?, type = ?, description = ?, 
                cover_image = ?, game_file = ?, status = ?, updated_at = ?
                WHERE id = ?''',
                (self.name, self.type, self.description, self.cover_image, 
                 self.game_file, self.status, current_time, self.id)
            )
            self.updated_at = current_time
        
        conn.commit()
        conn.close()
        return True
    
    def delete(self):
        if self.id is None:
            return False
        
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM games WHERE id = ?', (self.id,))
        conn.commit()
        conn.close()
        return True
    
    @staticmethod
    def get_by_id(game_id):
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM games WHERE id = ?', (game_id,))
        row = cursor.fetchone()
        conn.close()
        
        if row:
            return Game(
                id=row['id'],
                name=row['name'],
                type=row['type'],
                description=row['description'],
                cover_image=row['cover_image'],
                game_file=row['game_file'],
                status=row['status'],
                created_at=row['created_at'],
                updated_at=row['updated_at']
            )
        return None
    
    @staticmethod
    def get_all_published():
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM games WHERE status = 'published' ORDER BY created_at DESC")
        rows = cursor.fetchall()
        conn.close()
        
        games = []
        for row in rows:
            games.append(Game(
                id=row['id'],
                name=row['name'],
                type=row['type'],
                description=row['description'],
                cover_image=row['cover_image'],
                game_file=row['game_file'],
                status=row['status'],
                created_at=row['created_at'],
                updated_at=row['updated_at']
            ))
        return games
    
    @staticmethod
    def get_by_type(game_type):
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM games WHERE status = 'published' AND type = ? ORDER BY created_at DESC",
            (game_type,)
        )
        rows = cursor.fetchall()
        conn.close()
        
        games = []
        for row in rows:
            games.append(Game(
                id=row['id'],
                name=row['name'],
                type=row['type'],
                description=row['description'],
                cover_image=row['cover_image'],
                game_file=row['game_file'],
                status=row['status'],
                created_at=row['created_at'],
                updated_at=row['updated_at']
            ))
        return games
    
    @staticmethod
    def search(keyword):
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            '''SELECT * FROM games WHERE status = 'published' 
            AND (name LIKE ? OR description LIKE ?) ORDER BY created_at DESC''',
            (f'%{keyword}%', f'%{keyword}%')
        )
        rows = cursor.fetchall()
        conn.close()
        
        games = []
        for row in rows:
            games.append(Game(
                id=row['id'],
                name=row['name'],
                type=row['type'],
                description=row['description'],
                cover_image=row['cover_image'],
                game_file=row['game_file'],
                status=row['status'],
                created_at=row['created_at'],
                updated_at=row['updated_at']
            ))
        return games
    
    @staticmethod
    def get_all():
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM games ORDER BY created_at DESC')
        rows = cursor.fetchall()
        conn.close()
        
        games = []
        for row in rows:
            games.append(Game(
                id=row['id'],
                name=row['name'],
                type=row['type'],
                description=row['description'],
                cover_image=row['cover_image'],
                game_file=row['game_file'],
                status=row['status'],
                created_at=row['created_at'],
                updated_at=row['updated_at']
            ))
        return games
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'type': self.type,
            'description': self.description,
            'cover_image': self.cover_image,
            'game_file': self.game_file,
            'status': self.status,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }
