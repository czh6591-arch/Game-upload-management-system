// 登录功能模块
const loginForm = document.getElementById('login-form');
const messageContainer = document.getElementById('message-container');

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    // 如果已经登录，重定向到首页
    if (currentUser) {
        window.location.href = 'index.html';
        return;
    }
    
    // 绑定表单提交事件
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
});

// 处理登录
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    
    // 验证输入
    if (!username || !password) {
        showMessage('请输入用户名和密码', 'error');
        return;
    }
    
    try {
        const data = await apiRequest('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        
        showMessage('登录成功！正在跳转...', 'success');
        
        // 更新当前用户信息
        currentUser = data.user;
        updateUIForLoggedInUser();
        
        // 根据角色重定向
        setTimeout(() => {
            if (currentUser.role === 'admin') {
                window.location.href = 'admin-dashboard.html';
            } else {
                window.location.href = 'index.html';
            }
        }, 1000);
        
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 显示消息
function showMessage(message, type = 'info') {
    if (!messageContainer) return;
    
    messageContainer.innerHTML = '';
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${type}`;
    messageDiv.textContent = message;
    
    messageContainer.appendChild(messageDiv);
}
