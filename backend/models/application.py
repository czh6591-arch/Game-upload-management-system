import sqlite3
from datetime import datetime
from database import get_db_connection

class Application:
    STATUS_PENDING = 'pending'
    STATUS_APPROVED = 'approved'
    STATUS_REJECTED = 'rejected'
    
    def __init__(self, id=None, user_id=None, game_name=None, game_type=None, 
                 game_description=None, cover_image=None, game_file=None, 
                 status=STATUS_PENDING, rejection_reason=None, created_at=None, 
                 updated_at=None, reviewed_by=None):
        self.id = id
        self.user_id = user_id
        self.game_name = game_name
        self.game_type = game_type
        self.game_description = game_description
        self.cover_image = cover_image
        self.game_file = game_file
        self.status = status
        self.rejection_reason = rejection_reason
        self.created_at = created_at
        self.updated_at = updated_at
        self.reviewed_by = reviewed_by
    
    def save(self):
        conn = get_db_connection()
        cursor = conn.cursor()
        current_time = datetime.now().isoformat()
        
        if self.id is None:
            # 插入新申请
            cursor.execute(
                '''INSERT INTO applications (user_id, game_name, game_type, game_description, 
                cover_image, game_file, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                (self.user_id, self.game_name, self.game_type, self.game_description, 
                 self.cover_image, self.game_file, self.status, current_time, current_time)
            )
            self.id = cursor.lastrowid
            self.created_at = current_time
        else:
            # 更新现有申请
            cursor.execute(
                '''UPDATE applications SET user_id = ?, game_name = ?, game_type = ?, 
                game_description = ?, cover_image = ?, game_file = ?, status = ?, 
                rejection_reason = ?, updated_at = ?, reviewed_by = ?
                WHERE id = ?''',
                (self.user_id, self.game_name, self.game_type, self.game_description, 
                 self.cover_image, self.game_file, self.status, self.rejection_reason, 
                 current_time, self.reviewed_by, self.id)
            )
            self.updated_at = current_time
        
        conn.commit()
        conn.close()
        return True
    
    def approve(self, admin_id):
        self.status = Application.STATUS_APPROVED
        self.reviewed_by = admin_id
        self.save()
    
    def reject(self, admin_id, reason):
        self.status = Application.STATUS_REJECTED
        self.rejection_reason = reason
        self.reviewed_by = admin_id
        self.save()
    
    @staticmethod
    def get_by_id(application_id):
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM applications WHERE id = ?', (application_id,))
        row = cursor.fetchone()
        conn.close()
        
        if row:
            return Application(
                id=row['id'],
                user_id=row['user_id'],
                game_name=row['game_name'],
                game_type=row['game_type'],
                game_description=row['game_description'],
                cover_image=row['cover_image'],
                game_file=row['game_file'],
                status=row['status'],
                rejection_reason=row['rejection_reason'],
                created_at=row['created_at'],
                updated_at=row['updated_at'],
                reviewed_by=row['reviewed_by']
            )
        return None
    
    @staticmethod
    def get_by_user_id(user_id):
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            'SELECT * FROM applications WHERE user_id = ? ORDER BY created_at DESC',
            (user_id,)
        )
        rows = cursor.fetchall()
        conn.close()
        
        applications = []
        for row in rows:
            applications.append(Application(
                id=row['id'],
                user_id=row['user_id'],
                game_name=row['game_name'],
                game_type=row['game_type'],
                game_description=row['game_description'],
                cover_image=row['cover_image'],
                game_file=row['game_file'],
                status=row['status'],
                rejection_reason=row['rejection_reason'],
                created_at=row['created_at'],
                updated_at=row['updated_at'],
                reviewed_by=row['reviewed_by']
            ))
        return applications
    
    @staticmethod
    def get_all_pending():
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM applications WHERE status = ? ORDER BY created_at DESC",
            (Application.STATUS_PENDING,)
        )
        rows = cursor.fetchall()
        conn.close()
        
        applications = []
        for row in rows:
            applications.append(Application(
                id=row['id'],
                user_id=row['user_id'],
                game_name=row['game_name'],
                game_type=row['game_type'],
                game_description=row['game_description'],
                cover_image=row['cover_image'],
                game_file=row['game_file'],
                status=row['status'],
                rejection_reason=row['rejection_reason'],
                created_at=row['created_at'],
                updated_at=row['updated_at'],
                reviewed_by=row['reviewed_by']
            ))
        return applications
    
    @staticmethod
    def get_all():
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM applications ORDER BY created_at DESC')
        rows = cursor.fetchall()
        conn.close()
        
        applications = []
        for row in rows:
            applications.append(Application(
                id=row['id'],
                user_id=row['user_id'],
                game_name=row['game_name'],
                game_type=row['game_type'],
                game_description=row['game_description'],
                cover_image=row['cover_image'],
                game_file=row['game_file'],
                status=row['status'],
                rejection_reason=row['rejection_reason'],
                created_at=row['created_at'],
                updated_at=row['updated_at'],
                reviewed_by=row['reviewed_by']
            ))
        return applications
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'game_name': self.game_name,
            'game_type': self.game_type,
            'game_description': self.game_description,
            'cover_image': self.cover_image,
            'game_file': self.game_file,
            'status': self.status,
            'rejection_reason': self.rejection_reason,
            'created_at': self.created_at,
            'updated_at': self.updated_at,
            'reviewed_by': self.reviewed_by
        }
