// 注册功能模块
const registerForm = document.getElementById('register-form');
const messageContainer = document.getElementById('message-container');

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    // 如果已经登录，重定向到首页
    if (currentUser) {
        window.location.href = 'index.html';
        return;
    }
    
    // 绑定表单提交事件
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
});

// 处理注册
async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    
    // 验证输入
    if (!username || !password || !confirmPassword) {
        showMessage('请填写所有必填字段', 'error');
        return;
    }
    
    if (username.length < 3) {
        showMessage('用户名至少需要3个字符', 'error');
        return;
    }
    
    if (password.length < 6) {
        showMessage('密码至少需要6个字符', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showMessage('两次输入的密码不一致', 'error');
        return;
    }
    
    try {
        const data = await apiRequest('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        
        showMessage('注册成功！正在跳转到登录页面...', 'success');
        
        // 延迟跳转到登录页
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);
        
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
