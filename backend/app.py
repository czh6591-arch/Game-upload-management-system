from flask import Flask, request, jsonify, session, send_from_directory
from flask_cors import CORS
import os
from werkzeug.utils import secure_filename

from config import config
from database import init_app, init_db
from user import User
from game import Game
from application import Application
from auth import login_required, admin_required

def create_app(config_name='default'):
    app = Flask(__name__, static_folder='../frontend')
    app.config.from_object(config[config_name])
    config[config_name].init_app(app)
    
    # 启用CORS
    CORS(app, supports_credentials=True)
    
    # 初始化数据库
    init_app(app)
    
    # 确保上传目录存在
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'covers'), exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'games'), exist_ok=True)
    
    # 辅助函数：检查文件扩展名
    def allowed_file(filename, file_type):
        if '.' not in filename:
            return False
        ext = filename.rsplit('.', 1)[1].lower()
        return ext in app.config['ALLOWED_EXTENSIONS'].get(file_type, set())
    
    # 上传文件服务
    @app.route('/uploads/<folder>/<filename>')
    def uploaded_file(folder, filename):
        return send_from_directory(os.path.join(app.config['UPLOAD_FOLDER'], folder), filename)
    
    # 认证路由
    @app.route('/api/auth/register', methods=['POST'])
    def register():
        data = request.json
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({'error': '用户名和密码不能为空'}), 400
        
        # 检查用户名是否已存在
        if User.get_by_username(username):
            return jsonify({'error': '用户名已存在'}), 400
        
        # 创建新用户
        user = User(username=username, role='user')
        user.set_password(password)
        user.save()
        
        return jsonify({'message': '注册成功', 'user': user.to_dict()}), 201
    
    @app.route('/api/auth/login', methods=['POST'])
    def login():
        data = request.json
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({'error': '用户名和密码不能为空'}), 400
        
        user = User.get_by_username(username)
        if not user or not user.check_password(password):
            return jsonify({'error': '用户名或密码错误'}), 401
        
        # 设置会话
        session['user_id'] = user.id
        session['username'] = user.username
        session['role'] = user.role
        session.permanent = True
        
        return jsonify({'message': '登录成功', 'user': user.to_dict()}), 200
    
    @app.route('/api/auth/logout', methods=['POST'])
    def logout():
        session.clear()
        return jsonify({'message': '已退出登录'}), 200
    
    @app.route('/api/auth/current', methods=['GET'])
    def current_user():
        if 'user_id' in session:
            user = User.get_by_id(session['user_id'])
            if user:
                return jsonify({'user': user.to_dict()}), 200
        return jsonify({'error': '未登录'}), 401
    
    # 游戏相关路由（公开）
    @app.route('/api/games', methods=['GET'])
    def get_games():
        game_type = request.args.get('type')
        keyword = request.args.get('keyword')
        
        if game_type:
            games = Game.get_by_type(game_type)
        elif keyword:
            games = Game.search(keyword)
        else:
            games = Game.get_all_published()
        
        return jsonify({'games': [game.to_dict() for game in games]}), 200
    
    @app.route('/api/games/<int:game_id>', methods=['GET'])
    def get_game(game_id):
        game = Game.get_by_id(game_id)
        if not game or game.status != 'published':
            return jsonify({'error': '游戏不存在'}), 404
        
        return jsonify({'game': game.to_dict()}), 200
    
    # 游戏类型
    @app.route('/api/game-types', methods=['GET'])
    def get_game_types():
        return jsonify({'types': app.config['GAME_TYPES']}), 200
    
    # 玩家相关路由（需要登录）
    @app.route('/api/applications', methods=['GET'])
    @login_required
    def get_user_applications():
        user_id = session['user_id']
        applications = Application.get_by_user_id(user_id)
        return jsonify({'applications': [app.to_dict() for app in applications]}), 200
    
    @app.route('/api/applications', methods=['POST'])
    @login_required
    def create_application():
        user_id = session['user_id']
        
        # 处理表单数据
        game_name = request.form.get('game_name')
        game_type = request.form.get('game_type')
        game_description = request.form.get('game_description', '')
        
        if not game_name or not game_type:
            return jsonify({'error': '游戏名称和类型不能为空'}), 400
        
        # 处理文件上传
        cover_image = None
        game_file = None
        
        if 'cover_image' in request.files:
            file = request.files['cover_image']
            if file.filename and allowed_file(file.filename, 'images'):
                filename = secure_filename(f"{user_id}_{file.filename}")
                filepath = os.path.join(app.config['UPLOAD_FOLDER'], 'covers', filename)
                file.save(filepath)
                cover_image = f"/uploads/covers/{filename}"
        
        if 'game_file' in request.files:
            file = request.files['game_file']
            if file.filename and allowed_file(file.filename, 'games'):
                filename = secure_filename(f"{user_id}_{file.filename}")
                filepath = os.path.join(app.config['UPLOAD_FOLDER'], 'games', filename)
                file.save(filepath)
                game_file = f"/uploads/games/{filename}"
        
        # 创建申请
        application = Application(
            user_id=user_id,
            game_name=game_name,
            game_type=game_type,
            game_description=game_description,
            cover_image=cover_image,
            game_file=game_file,
            status=Application.STATUS_PENDING
        )
        application.save()
        
        return jsonify({'message': '申请提交成功', 'application': application.to_dict()}), 201
    
    @app.route('/api/applications/<int:application_id>', methods=['GET'])
    @login_required
    def get_application(application_id):
        user_id = session['user_id']
        user_role = session.get('role', 'user')
        
        application = Application.get_by_id(application_id)
        if not application:
            return jsonify({'error': '申请不存在'}), 404
        
        # 检查权限：玩家只能查看自己的申请，管理员可以查看所有
        if user_role != 'admin' and application.user_id != user_id:
            return jsonify({'error': '无权限查看此申请'}), 403
        
        return jsonify({'application': application.to_dict()}), 200
    
    # 管理员路由
    @app.route('/api/admin/applications/pending', methods=['GET'])
    @admin_required
    def get_pending_applications():
        applications = Application.get_all_pending()
        return jsonify({'applications': [app.to_dict() for app in applications]}), 200
    
    @app.route('/api/admin/applications/<int:application_id>/approve', methods=['POST'])
    @admin_required
    def approve_application(application_id):
        admin_id = session['user_id']
        
        application = Application.get_by_id(application_id)
        if not application:
            return jsonify({'error': '申请不存在'}), 404
        
        if application.status != Application.STATUS_PENDING:
            return jsonify({'error': '只能审核待处理的申请'}), 400
        
        # 批准申请
        application.approve(admin_id)
        
        # 创建游戏记录
        game = Game(
            name=application.game_name,
            type=application.game_type,
            description=application.game_description,
            cover_image=application.cover_image,
            game_file=application.game_file,
            status='published'
        )
        game.save()
        
        return jsonify({'message': '申请已批准', 'application': application.to_dict()}), 200
    
    @app.route('/api/admin/applications/<int:application_id>/reject', methods=['POST'])
    @admin_required
    def reject_application(application_id):
        admin_id = session['user_id']
        data = request.json
        reason = data.get('reason', '')
        
        if not reason:
            return jsonify({'error': '拒绝原因不能为空'}), 400
        
        application = Application.get_by_id(application_id)
        if not application:
            return jsonify({'error': '申请不存在'}), 404
        
        if application.status != Application.STATUS_PENDING:
            return jsonify({'error': '只能审核待处理的申请'}), 400
        
        # 拒绝申请
        application.reject(admin_id, reason)
        
        return jsonify({'message': '申请已拒绝', 'application': application.to_dict()}), 200
    
    @app.route('/api/admin/games', methods=['GET'])
    @admin_required
    def get_all_games():
        games = Game.get_all()
        return jsonify({'games': [game.to_dict() for game in games]}), 200
    
    @app.route('/api/admin/games/<int:game_id>', methods=['PUT'])
    @admin_required
    def update_game(game_id):
        game = Game.get_by_id(game_id)
        if not game:
            return jsonify({'error': '游戏不存在'}), 404
        
        data = request.json
        game.name = data.get('name', game.name)
        game.type = data.get('type', game.type)
        game.description = data.get('description', game.description)
        game.save()
        
        return jsonify({'message': '游戏信息已更新', 'game': game.to_dict()}), 200
    
    @app.route('/api/admin/games/<int:game_id>/unpublish', methods=['POST'])
    @admin_required
    def unpublish_game(game_id):
        game = Game.get_by_id(game_id)
        if not game:
            return jsonify({'error': '游戏不存在'}), 404
        
        game.status = 'removed'
        game.save()
        
        return jsonify({'message': '游戏已下架', 'game': game.to_dict()}), 200
    
    @app.route('/api/admin/games/<int:game_id>', methods=['DELETE'])
    @admin_required
    def delete_game(game_id):
        game = Game.get_by_id(game_id)
        if not game:
            return jsonify({'error': '游戏不存在'}), 404
        
        game.delete()
        return jsonify({'message': '游戏已删除'}), 200
    
    @app.route('/api/admin/applications', methods=['GET'])
    @admin_required
    def get_all_applications():
        applications = Application.get_all()
        return jsonify({'applications': [app.to_dict() for app in applications]}), 200
    
    # 首页路由 - 提供前端页面（放在最后，确保API路由优先匹配）
    @app.route('/')
    def index():
        return send_from_directory(app.static_folder, 'index.html')
    
    @app.route('/<path:path>')
    def static_file(path):
        return send_from_directory(app.static_folder, path)
    
    return app

app = create_app()

if __name__ == '__main__':
    with app.app_context():
        init_db()
    app.run(debug=True, host='0.0.0.0', port=5000)
