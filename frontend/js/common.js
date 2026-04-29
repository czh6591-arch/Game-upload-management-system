// 通用功能模块
const API_BASE_URL = '';

// 当前用户信息
let currentUser = null;

// DOM元素
const loginLink = document.getElementById('login-link');
const registerLink = document.getElementById('register-link');
const logoutBtn = document.getElementById('logout-btn');
const usernameDisplay = document.getElementById('username-display');
const myApplicationsLink = document.getElementById('my-applications-link');
const submitApplicationLink = document.getElementById('submit-application-link');
const adminPanelLink = document.getElementById('admin-panel-link');

// API请求封装
async function apiRequest(endpoint, options = {}) {
    const defaultOptions = {
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
        },
    };
    
    // 合并选项
    const mergedOptions = { ...defaultOptions, ...options };
    
    // 如果是FormData，不需要设置Content-Type（让浏览器自动设置multipart/form-data）
    if (options.body instanceof FormData) {
        delete mergedOptions.headers['Content-Type'];
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, mergedOptions);
        
        // 先检查响应状态
        if (!response.ok) {
            let errorMessage = '请求失败';
            
            // 尝试解析JSON错误信息
            try {
                const errorData = await response.json();
                errorMessage = errorData.error || `请求失败 (${response.status})`;
            } catch (jsonError) {
                // 如果不是JSON，尝试获取文本内容
                try {
                    const text = await response.text();
                    // 检查是否是HTML页面
                    if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
                        errorMessage = `服务器返回了错误页面，请检查网络连接或联系管理员 (状态码: ${response.status})`;
                    } else {
                        errorMessage = text || `请求失败 (${response.status})`;
                    }
                } catch (textError) {
                    errorMessage = `请求失败 (状态码: ${response.status})`;
                }
            }
            
            throw new Error(errorMessage);
        }
        
        // 解析成功的响应
        let data;
        try {
            data = await response.json();
        } catch (jsonError) {
            // 如果响应不是JSON，尝试获取文本
            try {
                const text = await response.text();
                if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
                    throw new Error('服务器返回了HTML页面而不是JSON数据');
                }
                throw new Error('响应格式错误，不是有效的JSON');
            } catch (textError) {
                throw new Error('无法解析服务器响应');
            }
        }
        
        return data;
    } catch (error) {
        console.error('API请求错误:', error);
        throw error;
    }
}

// 显示消息
function showMessage(message, type = 'info') {
    const container = document.getElementById('message-container');
    if (!container) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${type}`;
    messageDiv.textContent = message;
    
    container.innerHTML = '';
    container.appendChild(messageDiv);
    
    // 3秒后自动消失
    setTimeout(() => {
        if (messageDiv.parentNode === container) {
            container.removeChild(messageDiv);
        }
    }, 3000);
}

// 检查登录状态
async function checkLoginStatus() {
    try {
        const data = await apiRequest('/api/auth/current');
        currentUser = data.user;
        updateUIForLoggedInUser();
        return currentUser;
    } catch (error) {
        currentUser = null;
        updateUIForLoggedOutUser();
        return null;
    }
}

// 更新登录状态下的UI
function updateUIForLoggedInUser() {
    if (loginLink) loginLink.style.display = 'none';
    if (registerLink) registerLink.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'inline-block';
    if (usernameDisplay) {
        usernameDisplay.style.display = 'inline';
        usernameDisplay.textContent = `欢迎, ${currentUser.username}`;
    }
    
    // 玩家链接
    if (myApplicationsLink) {
        myApplicationsLink.style.display = 'inline';
        myApplicationsLink.href = 'user-dashboard.html';
    }
    if (submitApplicationLink) {
        submitApplicationLink.style.display = 'inline';
        submitApplicationLink.href = 'user-dashboard.html';
    }
    
    // 管理员链接
    if (adminPanelLink && currentUser.role === 'admin') {
        adminPanelLink.style.display = 'inline';
        adminPanelLink.href = 'admin-dashboard.html';
    }
}

// 更新登出状态下的UI
function updateUIForLoggedOutUser() {
    if (loginLink) loginLink.style.display = 'inline-block';
    if (registerLink) registerLink.style.display = 'inline-block';
    if (logoutBtn) logoutBtn.style.display = 'none';
    if (usernameDisplay) usernameDisplay.style.display = 'none';
    
    if (myApplicationsLink) myApplicationsLink.style.display = 'none';
    if (submitApplicationLink) submitApplicationLink.style.display = 'none';
    if (adminPanelLink) adminPanelLink.style.display = 'none';
}

// 登出
async function logout() {
    try {
        await apiRequest('/api/auth/logout', { method: 'POST' });
        currentUser = null;
        updateUIForLoggedOutUser();
        showMessage('已退出登录', 'success');
        
        // 重定向到首页
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 获取游戏类型
async function getGameTypes() {
    try {
        const data = await apiRequest('/api/game-types');
        return data.types;
    } catch (error) {
        console.error('获取游戏类型失败:', error);
        return [];
    }
}

// 填充游戏类型下拉框
async function populateGameTypes(selectElement) {
    const types = await getGameTypes();
    selectElement.innerHTML = '<option value="">请选择游戏类型</option>';
    types.forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        selectElement.appendChild(option);
    });
}

// 状态显示文本
function getStatusText(status) {
    const statusMap = {
        'pending': '待审核',
        'approved': '已通过',
        'rejected': '已拒绝',
        'published': '已发布',
        'removed': '已下架'
    };
    return statusMap[status] || status;
}

// 状态样式类
function getStatusClass(status) {
    const classMap = {
        'pending': 'status-pending',
        'approved': 'status-approved',
        'rejected': 'status-rejected'
    };
    return classMap[status] || '';
}

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    // 检查登录状态
    await checkLoginStatus();
    
    // 绑定登出按钮
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    // 绑定提交申请链接
    if (submitApplicationLink) {
        submitApplicationLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (!currentUser) {
                window.location.href = 'login.html';
                return;
            }
            window.location.href = 'user-dashboard.html';
        });
    }
});
