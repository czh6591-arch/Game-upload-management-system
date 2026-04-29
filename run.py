import sys
import os

# 获取项目根目录
project_root = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.join(project_root, 'backend')

# 添加backend目录和其子目录到sys.path
sys.path.insert(0, backend_dir)
sys.path.insert(0, os.path.join(backend_dir, 'models'))
sys.path.insert(0, os.path.join(backend_dir, 'utils'))

# 现在可以直接导入模块，不需要相对导入
from app import create_app

app = create_app()

if __name__ == '__main__':
    with app.app_context():
        from database import init_db
        init_db()
    app.run(debug=True, host='0.0.0.0', port=5000)
