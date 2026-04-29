// 用户控制面板功能模块
const applicationsList = document.getElementById('applications-list');
const newApplicationBtn = document.getElementById('new-application-btn');
const applicationModal = document.getElementById('application-modal');
const modalClose = document.getElementById('modal-close');
const cancelBtn = document.getElementById('cancel-btn');
const applicationForm = document.getElementById('application-form');
const applicationDetailModal = document.getElementById('application-detail-modal');
const detailModalClose = document.getElementById('detail-modal-close');
const messageContainer = document.getElementById('message-container');

// 当前选中的申请ID
let currentApplicationId = null;

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    // 主动检查登录状态（等待结果）
    const user = await checkLoginStatus();
    
    // 检查登录状态
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    
    // 填充游戏类型
    const gameTypeSelect = document.getElementById('game-type');
    if (gameTypeSelect) {
        await populateGameTypes(gameTypeSelect);
    }
    
    // 加载申请列表
    await loadApplications();
    
    // 绑定事件
    bindEvents();
});

// 绑定事件
function bindEvents() {
    // 新申请按钮
    if (newApplicationBtn) {
        newApplicationBtn.addEventListener('click', openApplicationModal);
    }
    
    // 模态框关闭
    if (modalClose) {
        modalClose.addEventListener('click', closeApplicationModal);
    }
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeApplicationModal);
    }
    
    if (detailModalClose) {
        detailModalClose.addEventListener('click', closeDetailModal);
    }
    
    // 点击模态框外部关闭
    if (applicationModal) {
        applicationModal.addEventListener('click', (e) => {
            if (e.target === applicationModal) {
                closeApplicationModal();
            }
        });
    }
    
    if (applicationDetailModal) {
        applicationDetailModal.addEventListener('click', (e) => {
            if (e.target === applicationDetailModal) {
                closeDetailModal();
            }
        });
    }
    
    // 表单提交
    if (applicationForm) {
        applicationForm.addEventListener('submit', handleSubmitApplication);
    }
}

// 加载申请列表
async function loadApplications() {
    try {
        applicationsList.innerHTML = '<div class="loading">加载中...</div>';
        
        const data = await apiRequest('/api/applications');
        const applications = data.applications;
        
        if (applications.length === 0) {
            applicationsList.innerHTML = `
                <div class="empty-state">
                    <h3>暂无申请</h3>
                    <p>您还没有提交过游戏上传申请</p>
                    <button class="btn btn-primary" onclick="openApplicationModal()">提交第一个申请</button>
                </div>
            `;
            return;
        }
        
        applicationsList.innerHTML = applications.map(app => createApplicationItem(app)).join('');
        
        // 绑定查看详情事件
        bindApplicationEvents();
        
    } catch (error) {
        applicationsList.innerHTML = `
            <div class="empty-state">
                <h3>加载失败</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// 创建申请项
function createApplicationItem(application) {
    const statusText = getStatusText(application.status);
    const statusClass = getStatusClass(application.status);
    
    return `
        <div class="application-item" data-application-id="${application.id}">
            <div class="application-header">
                <h3 class="application-title">${application.game_name}</h3>
                <span class="application-status ${statusClass}">${statusText}</span>
            </div>
            <div class="application-details">
                <p><strong>类型：</strong>${application.game_type}</p>
                <p><strong>提交时间：</strong>${new Date(application.created_at).toLocaleString('zh-CN')}</p>
                ${application.rejection_reason ? `<p><strong>拒绝原因：</strong>${application.rejection_reason}</p>` : ''}
            </div>
            <div class="application-actions">
                <button class="btn btn-primary btn-sm view-detail-btn" data-id="${application.id}">查看详情</button>
            </div>
        </div>
    `;
}

// 绑定申请项事件
function bindApplicationEvents() {
    const viewButtons = document.querySelectorAll('.view-detail-btn');
    viewButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const appId = btn.dataset.id;
            showApplicationDetail(appId);
        });
    });
}

// 显示申请详情
async function showApplicationDetail(appId) {
    try {
        const data = await apiRequest(`/api/applications/${appId}`);
        const application = data.application;
        currentApplicationId = appId;
        
        const statusText = getStatusText(application.status);
        const statusClass = getStatusClass(application.status);
        
        const coverImage = application.cover_image || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxOCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWwhemVjDwvdGV4dD48L3N2Zz4=';
        
        const detailContent = document.getElementById('application-detail-content');
        if (detailContent) {
            detailContent.innerHTML = `
                <div class="game-detail">
                    <img src="${coverImage}" alt="游戏封面" class="game-detail-cover">
                    <div class="game-detail-info">
                        <h3>${application.game_name}</h3>
                        <span class="application-status ${statusClass}">${statusText}</span>
                        <p><strong>类型：</strong>${application.game_type}</p>
                        <p><strong>简介：</strong>${application.game_description || '暂无'}</p>
                        <p><strong>提交时间：</strong>${new Date(application.created_at).toLocaleString('zh-CN')}</p>
                        ${application.updated_at ? `<p><strong>更新时间：</strong>${new Date(application.updated_at).toLocaleString('zh-CN')}</p>` : ''}
                        ${application.rejection_reason ? `<p><strong>拒绝原因：</strong>${application.rejection_reason}</p>` : ''}
                        ${application.game_file ? `<p><strong>游戏文件：</strong><a href="${application.game_file}" target="_blank">查看</a></p>` : ''}
                    </div>
                </div>
            `;
        }
        
        // 显示模态框
        if (applicationDetailModal) {
            applicationDetailModal.classList.add('active');
        }
        
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 打开申请模态框
function openApplicationModal() {
    if (applicationModal) {
        applicationModal.classList.add('active');
    }
}

// 关闭申请模态框
function closeApplicationModal() {
    if (applicationModal) {
        applicationModal.classList.remove('active');
    }
    // 重置表单
    if (applicationForm) {
        applicationForm.reset();
    }
}

// 关闭详情模态框
function closeDetailModal() {
    if (applicationDetailModal) {
        applicationDetailModal.classList.remove('active');
    }
    currentApplicationId = null;
}

// 提交申请
async function handleSubmitApplication(e) {
    e.preventDefault();
    
    const formData = new FormData();
    
    // 获取表单字段
    const gameName = document.getElementById('game-name').value.trim();
    const gameType = document.getElementById('game-type').value;
    const gameDescription = document.getElementById('game-description').value.trim();
    const coverImage = document.getElementById('cover-image').files[0];
    const gameFile = document.getElementById('game-file').files[0];
    
    // 验证必填字段
    if (!gameName || !gameType) {
        showMessage('请填写游戏名称和类型', 'error');
        return;
    }
    
    // 构建FormData
    formData.append('game_name', gameName);
    formData.append('game_type', gameType);
    if (gameDescription) {
        formData.append('game_description', gameDescription);
    }
    if (coverImage) {
        formData.append('cover_image', coverImage);
    }
    if (gameFile) {
        formData.append('game_file', gameFile);
    }
    
    try {
        const data = await apiRequest('/api/applications', {
            method: 'POST',
            body: formData
        });
        
        showMessage('申请提交成功！', 'success');
        closeApplicationModal();
        
        // 重新加载申请列表
        await loadApplications();
        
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
    
    // 3秒后自动消失
    setTimeout(() => {
        if (messageDiv.parentNode === messageContainer) {
            messageContainer.removeChild(messageDiv);
        }
    }, 3000);
}
