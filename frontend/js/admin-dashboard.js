// 管理员控制面板功能模块
const messageContainer = document.getElementById('message-container');
const adminMenu = document.querySelector('.admin-menu');
const tabContents = document.querySelectorAll('.tab-content');

// 待审核申请相关
const pendingApplicationsList = document.getElementById('pending-applications-list');

// 所有申请相关
const applicationsTableBody = document.getElementById('applications-table-body');

// 游戏管理相关
const gamesTableBody = document.getElementById('games-table-body');

// 审核模态框
const reviewModal = document.getElementById('review-modal');
const reviewModalClose = document.getElementById('review-modal-close');
const approveBtn = document.getElementById('approve-btn');
const rejectBtn = document.getElementById('reject-btn');
const cancelReviewBtn = document.getElementById('cancel-review-btn');
const rejectReasonGroup = document.getElementById('reject-reason-group');
const rejectReasonInput = document.getElementById('reject-reason');

// 编辑游戏模态框
const editGameModal = document.getElementById('edit-game-modal');
const editModalClose = document.getElementById('edit-modal-close');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const editGameForm = document.getElementById('edit-game-form');

// 当前选中的申请ID和游戏ID
let currentApplicationId = null;
let currentGameId = null;

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    // 主动检查登录状态（等待结果）
    const user = await checkLoginStatus();
    
    // 检查登录状态
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    
    // 检查管理员权限
    if (user.role !== 'admin') {
        showMessage('您没有管理员权限', 'error');
        window.location.href = 'index.html';
        return;
    }
    
    // 填充游戏类型
    const editGameType = document.getElementById('edit-game-type');
    if (editGameType) {
        await populateGameTypes(editGameType);
    }
    
    // 加载待审核申请
    await loadPendingApplications();
    
    // 绑定事件
    bindEvents();
});

// 绑定事件
function bindEvents() {
    // 菜单切换
    if (adminMenu) {
        const menuItems = adminMenu.querySelectorAll('a');
        menuItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                switchTab(item.dataset.tab);
            });
        });
    }
    
    // 审核模态框
    if (reviewModalClose) {
        reviewModalClose.addEventListener('click', closeReviewModal);
    }
    
    if (cancelReviewBtn) {
        cancelReviewBtn.addEventListener('click', closeReviewModal);
    }
    
    if (approveBtn) {
        approveBtn.addEventListener('click', handleApprove);
    }
    
    if (rejectBtn) {
        rejectBtn.addEventListener('click', handleReject);
    }
    
    // 编辑游戏模态框
    if (editModalClose) {
        editModalClose.addEventListener('click', closeEditModal);
    }
    
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', closeEditModal);
    }
    
    if (editGameForm) {
        editGameForm.addEventListener('submit', handleEditGame);
    }
    
    // 点击模态框外部关闭
    if (reviewModal) {
        reviewModal.addEventListener('click', (e) => {
            if (e.target === reviewModal) {
                closeReviewModal();
            }
        });
    }
    
    if (editGameModal) {
        editGameModal.addEventListener('click', (e) => {
            if (e.target === editGameModal) {
                closeEditModal();
            }
        });
    }
}

// 切换标签页
async function switchTab(tabName) {
    // 更新菜单激活状态
    const menuItems = adminMenu.querySelectorAll('a');
    menuItems.forEach(item => {
        item.classList.toggle('active', item.dataset.tab === tabName);
    });
    
    // 显示对应内容
    tabContents.forEach(content => {
        content.style.display = 'none';
    });
    
    const activeTab = document.getElementById(`${tabName}-tab`);
    if (activeTab) {
        activeTab.style.display = 'block';
    }
    
    // 加载对应数据
    switch (tabName) {
        case 'pending':
            await loadPendingApplications();
            break;
        case 'applications':
            await loadAllApplications();
            break;
        case 'games':
            await loadAllGames();
            break;
    }
}

// 加载待审核申请
async function loadPendingApplications() {
    try {
        pendingApplicationsList.innerHTML = '<div class="loading">加载中...</div>';
        
        const data = await apiRequest('/api/admin/applications/pending');
        const applications = data.applications;
        
        if (applications.length === 0) {
            pendingApplicationsList.innerHTML = `
                <div class="empty-state">
                    <h3>暂无待审核申请</h3>
                    <p>所有申请都已审核完成</p>
                </div>
            `;
            return;
        }
        
        pendingApplicationsList.innerHTML = applications.map(app => createPendingApplicationItem(app)).join('');
        
        // 绑定审核事件
        bindPendingApplicationEvents();
        
    } catch (error) {
        pendingApplicationsList.innerHTML = `
            <div class="empty-state">
                <h3>加载失败</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// 创建待审核申请项
function createPendingApplicationItem(application) {
    const coverImage = application.cover_image || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTUwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWwhemVjDwvdGV4dD48L3N2Zz4=';
    
    return `
        <div class="application-item" data-application-id="${application.id}">
            <div class="application-header">
                <h3 class="application-title">${application.game_name}</h3>
                <span class="application-status status-pending">待审核</span>
            </div>
            <div class="game-detail" style="grid-template-columns: 150px 1fr; gap: 1rem; margin: 1rem 0;">
                <img src="${coverImage}" alt="游戏封面" style="width: 150px; height: 100px; object-fit: cover; border-radius: 5px;">
                <div>
                    <p><strong>类型：</strong>${application.game_type}</p>
                    <p><strong>简介：</strong>${application.game_description || '暂无'}</p>
                    <p><strong>提交时间：</strong>${new Date(application.created_at).toLocaleString('zh-CN')}</p>
                    ${application.game_file ? `<p><strong>游戏文件：</strong><a href="${application.game_file}" target="_blank">查看</a></p>` : ''}
                </div>
            </div>
            <div class="application-actions">
                <button class="btn btn-success btn-sm approve-btn" data-id="${application.id}">通过</button>
                <button class="btn btn-danger btn-sm reject-btn" data-id="${application.id}">拒绝</button>
            </div>
        </div>
    `;
}

// 绑定待审核申请事件
function bindPendingApplicationEvents() {
    const approveButtons = document.querySelectorAll('.approve-btn');
    const rejectButtons = document.querySelectorAll('.reject-btn');
    
    approveButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const appId = btn.dataset.id;
            openReviewModal(appId, 'approve');
        });
    });
    
    rejectButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const appId = btn.dataset.id;
            openReviewModal(appId, 'reject');
        });
    });
}

// 加载所有申请
async function loadAllApplications() {
    try {
        applicationsTableBody.innerHTML = '<tr><td colspan="6" class="loading">加载中...</td></tr>';
        
        const data = await apiRequest('/api/admin/applications');
        const applications = data.applications;
        
        if (applications.length === 0) {
            applicationsTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">暂无申请记录</td></tr>';
            return;
        }
        
        applicationsTableBody.innerHTML = applications.map(app => `
            <tr>
                <td>${app.id}</td>
                <td>${app.game_name}</td>
                <td>${app.game_type}</td>
                <td><span class="application-status ${getStatusClass(app.status)}">${getStatusText(app.status)}</span></td>
                <td>${new Date(app.created_at).toLocaleString('zh-CN')}</td>
                <td class="table-actions">
                    <button class="btn btn-primary btn-sm view-app-btn" data-id="${app.id}">查看</button>
                </td>
            </tr>
        `).join('');
        
        // 绑定查看事件
        const viewButtons = document.querySelectorAll('.view-app-btn');
        viewButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const appId = btn.dataset.id;
                openReviewModal(appId, 'view');
            });
        });
        
    } catch (error) {
        applicationsTableBody.innerHTML = `<tr><td colspan="6" class="empty-state">加载失败: ${error.message}</td></tr>`;
    }
}

// 加载所有游戏
async function loadAllGames() {
    try {
        gamesTableBody.innerHTML = '<tr><td colspan="6" class="loading">加载中...</td></tr>';
        
        const data = await apiRequest('/api/admin/games');
        const games = data.games;
        
        if (games.length === 0) {
            gamesTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">暂无游戏</td></tr>';
            return;
        }
        
        gamesTableBody.innerHTML = games.map(game => `
            <tr>
                <td>${game.id}</td>
                <td>${game.name}</td>
                <td>${game.type}</td>
                <td><span class="application-status ${game.status === 'published' ? 'status-approved' : 'status-rejected'}">${getStatusText(game.status)}</span></td>
                <td>${new Date(game.created_at).toLocaleString('zh-CN')}</td>
                <td class="table-actions">
                    <button class="btn btn-primary btn-sm edit-game-btn" data-id="${game.id}">编辑</button>
                    ${game.status === 'published' ? `<button class="btn btn-secondary btn-sm unpublish-game-btn" data-id="${game.id}">下架</button>` : ''}
                    <button class="btn btn-danger btn-sm delete-game-btn" data-id="${game.id}">删除</button>
                </td>
            </tr>
        `).join('');
        
        // 绑定事件
        bindGameEvents();
        
    } catch (error) {
        gamesTableBody.innerHTML = `<tr><td colspan="6" class="empty-state">加载失败: ${error.message}</td></tr>`;
    }
}

// 绑定游戏事件
function bindGameEvents() {
    const editButtons = document.querySelectorAll('.edit-game-btn');
    const unpublishButtons = document.querySelectorAll('.unpublish-game-btn');
    const deleteButtons = document.querySelectorAll('.delete-game-btn');
    
    editButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const gameId = btn.dataset.id;
            openEditGameModal(gameId);
        });
    });
    
    unpublishButtons.forEach(btn => {
        btn.addEventListener('click', async () => {
            const gameId = btn.dataset.id;
            if (confirm('确定要下架此游戏吗？')) {
                await unpublishGame(gameId);
            }
        });
    });
    
    deleteButtons.forEach(btn => {
        btn.addEventListener('click', async () => {
            const gameId = btn.dataset.id;
            if (confirm('确定要删除此游戏吗？此操作不可撤销。')) {
                await deleteGame(gameId);
            }
        });
    });
}

// 打开审核模态框
async function openReviewModal(appId, mode) {
    currentApplicationId = appId;
    
    try {
        const data = await apiRequest(`/api/admin/applications/${appId}`);
        const application = data.application;
        
        // 填充详情
        const reviewDetail = document.getElementById('review-application-detail');
        if (reviewDetail) {
            const coverImage = application.cover_image || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxOCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWwhemVjDwvdGV4dD48L3N2Zz4=';
            
            reviewDetail.innerHTML = `
                <div class="game-detail" style="grid-template-columns: 1fr;">
                    <img src="${coverImage}" alt="游戏封面" style="width: 100%; max-height: 200px; object-fit: cover; border-radius: 5px; margin-bottom: 1rem;">
                    <div>
                        <h3>${application.game_name}</h3>
                        <p><strong>类型：</strong>${application.game_type}</p>
                        <p><strong>简介：</strong>${application.game_description || '暂无'}</p>
                        <p><strong>提交时间：</strong>${new Date(application.created_at).toLocaleString('zh-CN')}</p>
                        ${application.rejection_reason ? `<p><strong>拒绝原因：</strong>${application.rejection_reason}</p>` : ''}
                        ${application.game_file ? `<p><strong>游戏文件：</strong><a href="${application.game_file}" target="_blank">查看</a></p>` : ''}
                    </div>
                </div>
            `;
        }
        
        // 根据模式设置按钮显示
        if (approveBtn && rejectBtn) {
            if (mode === 'view') {
                approveBtn.style.display = 'none';
                rejectBtn.style.display = 'none';
                rejectReasonGroup.style.display = 'none';
            } else if (mode === 'approve') {
                approveBtn.style.display = 'inline-block';
                rejectBtn.style.display = 'inline-block';
                rejectReasonGroup.style.display = 'none';
            } else if (mode === 'reject') {
                approveBtn.style.display = 'inline-block';
                rejectBtn.style.display = 'inline-block';
                rejectReasonGroup.style.display = 'block';
            }
        }
        
        // 显示模态框
        if (reviewModal) {
            reviewModal.classList.add('active');
        }
        
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 关闭审核模态框
function closeReviewModal() {
    if (reviewModal) {
        reviewModal.classList.remove('active');
    }
    currentApplicationId = null;
    if (rejectReasonInput) {
        rejectReasonInput.value = '';
    }
}

// 处理通过
async function handleApprove() {
    if (!currentApplicationId) return;
    
    try {
        await apiRequest(`/api/admin/applications/${currentApplicationId}/approve`, {
            method: 'POST'
        });
        
        showMessage('申请已通过', 'success');
        closeReviewModal();
        
        // 重新加载数据
        await loadPendingApplications();
        
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 处理拒绝
async function handleReject() {
    if (!currentApplicationId) return;
    
    const reason = rejectReasonInput.value.trim();
    if (!reason) {
        showMessage('请输入拒绝原因', 'error');
        return;
    }
    
    try {
        await apiRequest(`/api/admin/applications/${currentApplicationId}/reject`, {
            method: 'POST',
            body: JSON.stringify({ reason })
        });
        
        showMessage('申请已拒绝', 'success');
        closeReviewModal();
        
        // 重新加载数据
        await loadPendingApplications();
        
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 打开编辑游戏模态框
async function openEditGameModal(gameId) {
    currentGameId = gameId;
    
    try {
        const data = await apiRequest(`/api/games/${gameId}`);
        const game = data.game;
        
        // 填充表单
        const editName = document.getElementById('edit-game-name');
        const editType = document.getElementById('edit-game-type');
        const editDescription = document.getElementById('edit-game-description');
        
        if (editName) editName.value = game.name;
        if (editType) editType.value = game.type;
        if (editDescription) editDescription.value = game.description || '';
        
        // 显示模态框
        if (editGameModal) {
            editGameModal.classList.add('active');
        }
        
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 关闭编辑游戏模态框
function closeEditModal() {
    if (editGameModal) {
        editGameModal.classList.remove('active');
    }
    currentGameId = null;
}

// 处理编辑游戏
async function handleEditGame(e) {
    e.preventDefault();
    
    if (!currentGameId) return;
    
    const name = document.getElementById('edit-game-name').value.trim();
    const type = document.getElementById('edit-game-type').value;
    const description = document.getElementById('edit-game-description').value.trim();
    
    if (!name || !type) {
        showMessage('请填写游戏名称和类型', 'error');
        return;
    }
    
    try {
        await apiRequest(`/api/admin/games/${currentGameId}`, {
            method: 'PUT',
            body: JSON.stringify({ name, type, description })
        });
        
        showMessage('游戏信息已更新', 'success');
        closeEditModal();
        
        // 重新加载游戏列表
        await loadAllGames();
        
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 下架游戏
async function unpublishGame(gameId) {
    try {
        await apiRequest(`/api/admin/games/${gameId}/unpublish`, {
            method: 'POST'
        });
        
        showMessage('游戏已下架', 'success');
        await loadAllGames();
        
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 删除游戏
async function deleteGame(gameId) {
    try {
        await apiRequest(`/api/admin/games/${gameId}`, {
            method: 'DELETE'
        });
        
        showMessage('游戏已删除', 'success');
        await loadAllGames();
        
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
