// 首页功能模块
const gamesGrid = document.getElementById('games-grid');
const searchInput = document.getElementById('search-input');
const typeFilter = document.getElementById('type-filter');
const searchBtn = document.getElementById('search-btn');
const gameDetailModal = document.getElementById('game-detail-modal');
const modalClose = document.getElementById('modal-close');

// 当前选中的游戏
let currentGame = null;

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    // 填充游戏类型筛选
    await populateGameTypes(typeFilter);
    
    // 加载游戏列表
    await loadGames();
    
    // 绑定事件
    bindEvents();
});

// 绑定事件
function bindEvents() {
    // 搜索按钮
    if (searchBtn) {
        searchBtn.addEventListener('click', handleSearch);
    }
    
    // 回车搜索
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                handleSearch();
            }
        });
    }
    
    // 类型筛选变化
    if (typeFilter) {
        typeFilter.addEventListener('change', handleSearch);
    }
    
    // 模态框关闭
    if (modalClose) {
        modalClose.addEventListener('click', closeModal);
    }
    
    // 点击模态框外部关闭
    if (gameDetailModal) {
        gameDetailModal.addEventListener('click', (e) => {
            if (e.target === gameDetailModal) {
                closeModal();
            }
        });
    }
}

// 处理搜索
async function handleSearch() {
    const keyword = searchInput.value.trim();
    const gameType = typeFilter.value;
    
    let endpoint = '/api/games';
    let params = [];
    
    if (keyword) {
        params.push(`keyword=${encodeURIComponent(keyword)}`);
    }
    
    if (gameType) {
        params.push(`type=${encodeURIComponent(gameType)}`);
    }
    
    if (params.length > 0) {
        endpoint += `?${params.join('&')}`;
    }
    
    await loadGames(endpoint);
}

// 加载游戏列表
async function loadGames(endpoint = '/api/games') {
    try {
        gamesGrid.innerHTML = '<div class="loading">加载中...</div>';
        
        const data = await apiRequest(endpoint);
        const games = data.games;
        
        if (games.length === 0) {
            gamesGrid.innerHTML = `
                <div class="empty-state">
                    <h3>暂无游戏</h3>
                    <p>没有找到符合条件的游戏</p>
                </div>
            `;
            return;
        }
        
        gamesGrid.innerHTML = games.map(game => createGameCard(game)).join('');
        
        // 绑定卡片点击事件
        bindGameCardEvents();
        
    } catch (error) {
        gamesGrid.innerHTML = `
            <div class="empty-state">
                <h3>加载失败</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// 创建游戏卡片
function createGameCard(game) {
    const coverImage = game.cover_image || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjE4MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNiIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWwhemVjDwvdGV4dD48L3N2Zz4=';
    
    return `
        <div class="game-card" data-game-id="${game.id}">
            <img src="${coverImage}" alt="${game.name}" class="game-cover">
            <div class="game-info">
                <h3 class="game-title">${game.name}</h3>
                <span class="game-type">${game.type}</span>
                <p class="game-description">${game.description || '暂无简介'}</p>
            </div>
        </div>
    `;
}

// 绑定游戏卡片事件
function bindGameCardEvents() {
    const cards = document.querySelectorAll('.game-card');
    cards.forEach(card => {
        card.addEventListener('click', () => {
            const gameId = card.dataset.gameId;
            showGameDetail(gameId);
        });
    });
}

// 显示游戏详情
async function showGameDetail(gameId) {
    try {
        const data = await apiRequest(`/api/games/${gameId}`);
        currentGame = data.game;
        
        // 填充模态框内容
        const modalGameTitle = document.getElementById('modal-game-title');
        const modalGameCover = document.getElementById('modal-game-cover');
        const modalGameType = document.getElementById('modal-game-type');
        const modalGameDescription = document.getElementById('modal-game-description');
        const modalGameCreated = document.getElementById('modal-game-created');
        const modalGameDownload = document.getElementById('modal-game-download');
        
        if (modalGameTitle) modalGameTitle.textContent = currentGame.name;
        
        if (modalGameCover) {
            modalGameCover.src = currentGame.cover_image || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWwhemVjDwvdGV4dD48L3N2Zz4=';
        }
        
        if (modalGameType) {
            modalGameType.textContent = currentGame.type;
            modalGameType.className = 'game-type';
        }
        
        if (modalGameDescription) {
            modalGameDescription.textContent = currentGame.description || '暂无简介';
        }
        
        if (modalGameCreated) {
            modalGameCreated.textContent = new Date(currentGame.created_at).toLocaleString('zh-CN');
        }
        
        if (modalGameDownload) {
            if (currentGame.game_file) {
                modalGameDownload.href = currentGame.game_file;
                modalGameDownload.style.display = 'inline-block';
            } else {
                modalGameDownload.style.display = 'none';
            }
        }
        
        // 显示模态框
        if (gameDetailModal) {
            gameDetailModal.classList.add('active');
        }
        
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

// 关闭模态框
function closeModal() {
    if (gameDetailModal) {
        gameDetailModal.classList.remove('active');
    }
    currentGame = null;
}
