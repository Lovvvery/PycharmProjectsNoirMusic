const audio = new Audio();
audio.crossOrigin = "anonymous";
let isPlaying = false, currentTrackIndex = -1, allTracks = [], lastSearchTracks = [];
let favorites = JSON.parse(localStorage.getItem('noir_favs')) || [];
let hiddenTracks = JSON.parse(localStorage.getItem('noir_hidden')) || []; // Скрытые треки
let currentView = 'home'; // Отслеживаем какой раздел открыт: 'home' или 'favs'
let viewMode = localStorage.getItem('noir_view_mode') || 'grid'; // 'grid' или 'list'
let isShuffleOn = JSON.parse(localStorage.getItem('noir_shuffle')) || false; // Режим перемешивания
let currentTrackUrl = null; // Отслеживаем текущий трек по URL (для избранного)
let lastDeletedTrack = null; // Сохраняем последний удаленный трек для восстановления

// === КЕШИРОВАНИЕ URL ТРЕКОВ ===
function cacheTrackUrl(scUrl, audioUrl) {
    const cache = JSON.parse(localStorage.getItem('noir_url_cache')) || {};
    cache[scUrl] = audioUrl;
    localStorage.setItem('noir_url_cache', JSON.stringify(cache));
}

function getCachedUrl(scUrl) {
    const cache = JSON.parse(localStorage.getItem('noir_url_cache')) || {};
    return cache[scUrl] || null;
}

// Обработчик кнопок "Все" в категориях
document.querySelectorAll('.view-all').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        const query = btn.getAttribute('data-query');
        if (query) {
            searchMusic(query);
        }
    });
});

// Предзагрузка следующего трека в фоне
async function preloadNextTrack() {
    // Определяем текущий плейлист в зависимости от вида
    let currentTracks = [];
    if (currentView === 'favs') {
        currentTracks = favorites;
    } else if (lastSearchTracks.length > 0) {
        currentTracks = lastSearchTracks;
    } else {
        currentTracks = allTracks;
    }
    
    if (currentTracks.length === 0) return;
    
    let nextIndex = currentTrackIndex + 1;
    
    if (isShuffleOn) {
        nextIndex = Math.floor(Math.random() * currentTracks.length);
    } else if (nextIndex >= currentTracks.length) {
        return; // Конец плейлиста
    }
    
    const nextTrack = currentTracks[nextIndex];
    if (!nextTrack) return;
    
    // Если URL уже закеширован, не загружаем
    if (getCachedUrl(nextTrack.sc_url)) return;
    
    try {
        const res = await fetch(`http://127.0.0.1:8000/get_url?url=${encodeURIComponent(nextTrack.sc_url)}`);
        const data = await res.json();
        if (data.real_url) {
            cacheTrackUrl(nextTrack.sc_url, data.real_url);
            console.log('Preloaded:', nextTrack.title);
        }
    } catch (e) { console.error('Preload error:', e); }
}

// Очистка кеша при выходе
window.addEventListener('beforeunload', () => {
    localStorage.removeItem('noir_url_cache');
});

const playBtn = document.getElementById('playBtn');
const searchInput = document.getElementById('searchInput');
const searchInputHero = document.getElementById('searchInputHero');
const musicGrid = document.getElementById('musicGrid');
const progressFill = document.querySelector('.progress-fill');
const playerTitle = document.getElementById('playerTitle');
const playerArtist = document.getElementById('playerArtist');
const playerCover = document.getElementById('playerCover');

window.onload = async () => {
    // Восстановление громкости
    const savedVolume = localStorage.getItem('noir_volume');
    const volSlider = document.querySelector('.vol-slider');
    if (savedVolume) {
        volSlider.value = savedVolume;
        audio.volume = savedVolume / 100;
    }
    
    // Загрузка главной страницы с контентом
    await loadHomePage();
    
    // Восстановление трека после загрузки рекомендаций
    const savedTrack = JSON.parse(localStorage.getItem('noir_current_track'));
    if (savedTrack && allTracks.length > 0) {
        const foundTrack = allTracks.find(t => t.sc_url === savedTrack.sc_url);
        if (foundTrack) {
            const idx = allTracks.indexOf(foundTrack);
            currentTrackIndex = idx;
            await playTrack(foundTrack);
            const savedTime = localStorage.getItem('noir_track_time');
            if (savedTime) {
                audio.currentTime = parseFloat(savedTime);
            }
            if (JSON.parse(localStorage.getItem('noir_was_playing'))) {
                audio.play();
                isPlaying = true;
                playBtn.innerHTML = '<i class="ri-pause-fill"></i>';
            }
            // Выделяем восстановленный трек
            updateNowPlayingHighlight(savedTrack.sc_url);
        }
    }
    
    // Установка сохраненного вида
    setViewMode(viewMode);
    
    // Установка состояния кнопки shuffle
    updateShuffleButton();
    
    // Загрузка контента главной страницы
    loadHomePage();
};

function showSearchResults() {
    document.getElementById('homeView').style.display = 'none';
    document.getElementById('searchResultsView').style.display = 'block';
}

function showHome() {
    document.getElementById('homeView').style.display = 'block';
    document.getElementById('searchResultsView').style.display = 'none';
}

async function loadHomePage() {
    // Загружаем разные категории
    await loadRecommendations();
    await loadTrendings();
    await loadPopularArtists();
}

async function loadRecommendations() {
    await loadSectionTracks('Русский рэп', 'recTracks');
}

async function loadTrendings() {
    await loadSectionTracks('Рэп', 'trendTracks');
}

async function loadPopularArtists() {
    await loadSectionTracks('Электро', 'artistTracks');
}

async function loadSectionTracks(query, elementId) {
    try {
        const res = await fetch(`http://127.0.0.1:8000/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        const tracks = data.tracks ? data.tracks.slice(0, 6) : [];
        
        const container = document.getElementById(elementId);
        // Проверяем что мы еще на главной странице и элемент видим
        if (!container || document.getElementById('homeView').style.display === 'none') {
            return;
        }
        
        container.innerHTML = '';
        
        tracks.forEach(track => {
            const card = document.createElement('div');
            card.className = 'track-card';
            card.innerHTML = `
                <img src="${track.cover}">
                <h3>${track.title}</h3>
                <p>${track.artist}</p>
                <button class="track-menu-btn" data-url="${track.sc_url}">⋮</button>
            `;
            
            card.onclick = (e) => {
                if (e.target.classList.contains('track-menu-btn')) return;
                // Воспроизводим трек, но остаемся на главной странице
                allTracks = data.tracks || [];
                const idx = allTracks.findIndex(t => t.sc_url === track.sc_url);
                currentTrackIndex = idx !== -1 ? idx : 0;
                playTrack(track);
            };
            
            const menuBtn = card.querySelector('.track-menu-btn');
            menuBtn.onclick = (e) => {
                e.stopPropagation();
                showTrackMenu(track, menuBtn);
            };
            
            container.appendChild(card);
        });
    } catch (err) { console.error(err); }
}

async function searchMusic(query) {
    if (!query) return;
    document.getElementById('resultsTitle').innerText = "Ищем...";
    document.getElementById('loadingSpinner').style.display = 'flex';
    try {
        const res = await fetch(`http://127.0.0.1:8000/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        allTracks = data.tracks || [];
        lastSearchTracks = [...allTracks];
        currentView = 'home'; // Переходим на главную после поиска
        document.getElementById('navHome').classList.add('active');
        document.getElementById('navFavs').classList.remove('active');
        currentTrackIndex = -1;
        renderGrid(allTracks, "Результаты");
        showSearchResults();
    } catch (err) { console.error(err); }
    finally {
        document.getElementById('loadingSpinner').style.display = 'none';
    }
}

function renderGrid(tracks, title) {
    musicGrid.innerHTML = '';
    
    tracks.forEach((t, i) => {
        const card = document.createElement('div');
        card.className = 'track-card';
        
        if (viewMode === 'list') {
            // Режим списка
            card.innerHTML = `
                <img src="${t.cover}">
                <div>
                    <h3>${t.title}</h3>
                    <p class="track-artist" data-artist="${t.artist}">${t.artist}</p>
                </div>
                <button class="track-menu-btn" data-url="${t.sc_url}">⋮</button>
            `;
        } else {
            // Режим сетки
            card.innerHTML = `
                <img src="${t.cover}">
                <h3>${t.title}</h3>
                <p class="track-artist" data-artist="${t.artist}">${t.artist}</p>
                <button class="track-menu-btn" data-url="${t.sc_url}">⋮</button>
            `;
        }
        
        // Клик на трек - воспроизведение
        card.onclick = (e) => {
            if (e.target.classList.contains('track-menu-btn') || e.target.classList.contains('track-artist')) return;
            const trackIdx = allTracks.findIndex(track => track.sc_url === t.sc_url);
            currentTrackIndex = trackIdx !== -1 ? trackIdx : i;
            playTrack(t);
        };
        
        // Клик на исполнителя - поиск по нему
        const artistEl = card.querySelector('.track-artist');
        artistEl.onclick = (e) => {
            e.stopPropagation();
            searchMusic(t.artist);
        };
        
        // Клик на меню (три точки)
        const menuBtn = card.querySelector('.track-menu-btn');
        menuBtn.onclick = (e) => {
            e.stopPropagation();
            showTrackMenu(t, menuBtn);
        };
        
        musicGrid.appendChild(card);
    });
    document.getElementById('resultsTitle').innerText = title;
    
    // Выделяем текущий трек если он есть в этой сетке
    if (currentTrackIndex !== -1 && allTracks[currentTrackIndex]) {
        updateNowPlayingHighlight(allTracks[currentTrackIndex].sc_url);
    }
}

function showTrackMenu(track, menuBtn) {
    // Удаляем старое меню если оно есть
    const oldMenu = document.querySelector('.track-context-menu');
    if (oldMenu) oldMenu.remove();
    
    const menu = document.createElement('div');
    menu.className = 'track-context-menu';
    menu.innerHTML = `
        <button class="menu-item" id="infoBtn">📋 Информация</button>
        <button class="menu-item" id="deleteBtn">🗑️ Удалить трек</button>
    `;
    
    document.body.appendChild(menu);
    
    // Позиционируем меню у кнопки
    const rect = menuBtn.getBoundingClientRect();
    menu.style.top = (rect.bottom + 5) + 'px';
    menu.style.left = (rect.left - 100) + 'px';
    
    // Обработчики
    menu.querySelector('#infoBtn').onclick = () => {
        showTrackInfo(track);
        menu.remove();
    };
    
    menu.querySelector('#deleteBtn').onclick = () => {
        // Сохраняем удаленный трек для возможного восстановления
        lastDeletedTrack = { track, timestamp: Date.now() };
        
        // Удаляем трек из favorites
        favorites = favorites.filter(f => f.sc_url !== track.sc_url);
        localStorage.setItem('noir_favs', JSON.stringify(favorites));
        
        // Удаляем из allTracks
        allTracks = allTracks.filter(t => t.sc_url !== track.sc_url);
        
        // Удаляем из lastSearchTracks
        lastSearchTracks = lastSearchTracks.filter(t => t.sc_url !== track.sc_url);
        
        // Если удаляем текущий трек, переходим к следующему
        if (currentTrackUrl === track.sc_url) {
            currentTrackUrl = null;
            if (allTracks.length > 0) {
                currentTrackIndex = Math.min(currentTrackIndex, allTracks.length - 1);
                playTrack(allTracks[currentTrackIndex]);
            } else {
                audio.pause();
                audio.src = '';
                playerTitle.innerText = 'Нет треков';
                isPlaying = false;
                playBtn.innerHTML = '<i class="ri-play-fill"></i>';
            }
        }
        
        // Показываем уведомление с возможностью отмены
        showUndoNotification(track);
        
        // Перерендериваем сетку
        if (currentView === 'home') renderGrid(allTracks, 'Элементы');
        else if (currentView === 'favs') renderGrid(favorites, 'Твоё Любимое');
        menu.remove();
    };
    
    // Закрываем меню при клике вне його
    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            if (!menu.contains(e.target) && !menuBtn.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        });
    }, 0);
}

function showTrackInfo(track) {
    // Получаем длительность из audio элемента если трек играет
    let duration = "неизвестно";
    if (audio.src && (allTracks[currentTrackIndex]?.sc_url === track.sc_url)) {
        const mins = Math.floor(audio.duration / 60);
        const secs = Math.floor(audio.duration % 60);
        duration = mins + ":" + (secs < 10 ? "0" : "") + secs;
    }
    
    const modal = document.createElement('div');
    modal.className = 'track-modal';
    modal.innerHTML = `
        <div class="modal-backdrop"></div>
        <div class="modal-content">
            <button class="modal-close">×</button>
            <div class="modal-cover"><img src="${track.cover}" alt="cover"></div>
            <div class="modal-info">
                <h2>${track.title}</h2>
                <p class="modal-artist">${track.artist}</p>
                <div class="modal-meta">
                    <div class="meta-item">
                        <span class="meta-label">Длительность</span>
                        <span class="meta-value">${duration}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">URL</span>
                        <span class="meta-value url-value">${track.sc_url}</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('.modal-close').onclick = () => modal.remove();
    modal.querySelector('.modal-backdrop').onclick = () => modal.remove();
}

async function playTrack(track) {
    playerTitle.innerText = "Загрузка...";
    try {
        let audioUrl = getCachedUrl(track.sc_url);
        
        // Если URL не в кеше, загружаем с сервера
        if (!audioUrl) {
            const res = await fetch(`http://127.0.0.1:8000/get_url?url=${encodeURIComponent(track.sc_url)}`);
            const data = await res.json();
            audioUrl = data.real_url;
            if (audioUrl) {
                cacheTrackUrl(track.sc_url, audioUrl);
            }
        }
        
        if (audioUrl) {
            audio.src = audioUrl;
            audio.play();
            playerTitle.innerText = track.title;
            playerArtist.innerText = track.artist;
            playerCover.src = track.cover;
            isPlaying = true;
            playBtn.innerHTML = '<i class="ri-pause-fill"></i>';
            currentTrackUrl = track.sc_url; // Сохраняем текущий трек по URL
            updateLikeIcon(track.sc_url);
            // Сохраняем трек
            localStorage.setItem('noir_current_track', JSON.stringify(track));
            localStorage.setItem('noir_was_playing', 'true');
            // Выделяем текущий трек в сетке
            updateNowPlayingHighlight(track.sc_url);
            // Предзагружаем следующий трек в фоне
            preloadNextTrack();
        }
    } catch (e) { playerTitle.innerText = "Ошибка"; }
}

// УПРАВЛЕНИЕ
playBtn.onclick = () => {
    if (!audio.src || !currentTrackUrl) return;
    isPlaying ? audio.pause() : audio.play();
    isPlaying = !isPlaying;
    playBtn.innerHTML = isPlaying ? '<i class="ri-pause-fill"></i>' : '<i class="ri-play-fill"></i>';
};

document.getElementById('nextBtn').onclick = () => {
    if (isShuffleOn) {
        // В режиме перемешивания выбираем случайный трек
        const randomIndex = Math.floor(Math.random() * allTracks.length);
        currentTrackIndex = randomIndex;
        playTrack(allTracks[currentTrackIndex]);
    } else {
        // Обычный режим - следующий трек по порядку
        if (currentTrackIndex < allTracks.length - 1) {
            currentTrackIndex++;
            playTrack(allTracks[currentTrackIndex]);
        }
    }
};

document.getElementById('prevBtn').onclick = () => {
    if (currentTrackIndex > 0) {
        currentTrackIndex--;
        playTrack(allTracks[currentTrackIndex]);
    }
};

// ГРОМКОСТЬ
const volSlider = document.querySelector('.vol-slider');
volSlider.oninput = (e) => {
    audio.volume = e.target.value / 100;
    localStorage.setItem('noir_volume', e.target.value);
};

// ИЗБРАННОЕ
const likeBtn = document.getElementById('likeBtn');
likeBtn.onclick = () => {
    if (!currentTrackUrl) return;
    // Ищем трек по URL во всех возможных местах
    let track = allTracks.find(t => t.sc_url === currentTrackUrl);
    if (!track) track = favorites.find(t => t.sc_url === currentTrackUrl);
    if (!track) track = lastSearchTracks.find(t => t.sc_url === currentTrackUrl);
    // Если трек удален - берем из lastDeletedTrack
    if (!track && lastDeletedTrack && lastDeletedTrack.track.sc_url === currentTrackUrl) {
        track = lastDeletedTrack.track;
    }
    if (!track) return;
    
    const idx = favorites.findIndex(f => f.sc_url === track.sc_url);
    if (idx === -1) {
        favorites.unshift(track);
        lastDeletedTrack = null; // Очищаем если добавляем обратно
    } else {
        favorites.splice(idx, 1);
    }
    localStorage.setItem('noir_favs', JSON.stringify(favorites));
    updateLikeIcon(track.sc_url);
    // Если мы в разделе "Избранное", обновляем массив и сетку
    if (currentView === 'favs') {
        allTracks = [...favorites]; // Синхронизируем allTracks с обновленным favorites
        renderGrid(favorites, "Твоё Любимое");
    }
};

function showUndoNotification(track) {
    console.log('Creating undo notification for:', track.title);
    
    // Удаляем старое уведомление если оно есть
    const oldNotif = document.querySelector('.undo-notification');
    if (oldNotif) oldNotif.remove();
    
    const notif = document.createElement('div');
    notif.className = 'undo-notification';
    notif.innerHTML = `
        <span>🗑️ Трек удален</span>
        <button id="undoBtn">Отменить</button>
    `;
    
    // Добавляем сразу с классом show для видимости
    notif.classList.add('show');
    
    document.body.appendChild(notif);
    console.log('Notification added to DOM');
    
    let undoTimeout;
    const undoBtn = notif.querySelector('#undoBtn');
    
    undoBtn.onclick = () => {
        console.log('Undo clicked');
        if (lastDeletedTrack) {
            const deletedTrack = lastDeletedTrack.track;
            // Возвращаем трек в favorites
            favorites.unshift(deletedTrack);
            localStorage.setItem('noir_favs', JSON.stringify(favorites));
            
            // Перерендериваем
            if (currentView === 'favs') {
                allTracks = [...favorites];
                renderGrid(favorites, "Твоё Любимое");
            }
            
            lastDeletedTrack = null;
        }
        clearTimeout(undoTimeout);
        notif.remove();
    };
    
    // Автоудаление уведомления через 5 секунд
    undoTimeout = setTimeout(() => {
        console.log('Notification auto-remove after 5s');
        if (notif.parentElement) {
            notif.classList.remove('show');
            setTimeout(() => {
                if (notif.parentElement) notif.remove();
            }, 300);
        }
        lastDeletedTrack = null;
    }, 5000);
}

function updateLikeIcon(url) {
    const isFav = favorites.some(f => f.sc_url === url);
    likeBtn.innerHTML = `<i class="${isFav ? 'ri-heart-fill' : 'ri-heart-line'}"></i>`;
    likeBtn.style.color = isFav ? 'var(--accent)' : '#666';
}

function updateNowPlayingHighlight(trackUrl) {
    // Удаляем выделение со всех треков
    document.querySelectorAll('.track-card.now-playing').forEach(card => {
        card.classList.remove('now-playing');
    });
    
    // Добавляем выделение текущему треку
    const allCards = document.querySelectorAll('.track-card');
    allCards.forEach(card => {
        const menuBtn = card.querySelector('.track-menu-btn');
        if (menuBtn && menuBtn.getAttribute('data-url') === trackUrl) {
            card.classList.add('now-playing');
        }
    });
}

// НАВИГАЦИЯ МЕНЮ
document.getElementById('navHome').onclick = () => {
    document.getElementById('navHome').classList.add('active');
    document.getElementById('navFavs').classList.remove('active');
    currentView = 'home';
    showHome();
};

document.getElementById('navFavs').onclick = () => {
    document.getElementById('navFavs').classList.add('active');
    document.getElementById('navHome').classList.remove('active');
    currentView = 'favs';
    showSearchResults();
    allTracks = [...favorites]; // Меняем allTracks на избранное
    currentTrackIndex = -1; // Сбрасываем индекс
    renderGrid(favorites, "Твоё Любимое");
};

// СКАЧИВАНИЕ
document.getElementById('downloadBtn').onclick = () => {
    if (!audio.src) return;
    const a = document.createElement('a');
    a.href = audio.src;
    a.download = `${playerTitle.innerText}.mp3`;
    a.click();
};

// ПОИСК
searchInput.onkeypress = (e) => { if (e.key === 'Enter') searchMusic(searchInput.value); };
searchInputHero.onkeypress = (e) => { if (e.key === 'Enter') searchMusic(searchInputHero.value); };

// КАТЕГОРИИ
document.getElementById('catTrending').onclick = () => {
    searchMusic('Рэп');
};

document.getElementById('catFavorites').onclick = () => {
    document.getElementById('navFavs').classList.add('active');
    document.getElementById('navHome').classList.remove('active');
    currentView = 'favs';
    showSearchResults();
    allTracks = [...favorites];
    currentTrackIndex = -1;
    renderGrid(favorites, "Твоё Любимое");
};

document.getElementById('catPopular').onclick = () => {
    searchMusic('Популярное');
};

document.getElementById('catGenres').onclick = () => {
    searchMusic('Электро');
};

// ПРОГРЕСС
audio.ontimeupdate = () => {
    const pct = (audio.currentTime / audio.duration) * 100 || 0;
    progressFill.style.width = pct + '%';
    const fmt = (t) => Math.floor(t / 60) + ":" + Math.floor(t % 60).toString().padStart(2, '0');
    document.getElementById('currTime').innerText = fmt(audio.currentTime);
    if (audio.duration) document.getElementById('totalTime').innerText = fmt(audio.duration);
    // Сохраняем время проигрывания
    localStorage.setItem('noir_track_time', audio.currentTime);
    localStorage.setItem('noir_was_playing', isPlaying);
};

// КЛИК НА ПРОГРЕСС БАР
const progressBar = document.querySelector('.progress-bar');
progressBar.onclick = (e) => {
    if (!audio.duration) return;
    const rect = progressBar.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    audio.currentTime = percent * audio.duration;
};

// АВТОМАТИЧЕСКОЕ ПЕРЕКЛЮЧЕНИЕ НА СЛЕДУЮЩИЙ ТРЕК
audio.onended = () => {
    if (isShuffleOn) {
        // В режиме перемешивания выбираем случайный трек
        const randomIndex = Math.floor(Math.random() * allTracks.length);
        currentTrackIndex = randomIndex;
        playTrack(allTracks[currentTrackIndex]);
    } else {
        // Обычный режим - следующий трек по порядку
        if (currentTrackIndex < allTracks.length - 1) {
            currentTrackIndex++;
            playTrack(allTracks[currentTrackIndex]);
        }
    }
};

// ПЕРЕКЛЮЧЕНИЕ ВИДА
function setViewMode(mode) {
    viewMode = mode;
    localStorage.setItem('noir_view_mode', mode);
    
    // Обновляем кнопки
    const gridBtn = document.getElementById('gridViewBtn');
    const listBtn = document.getElementById('listViewBtn');
    if (mode === 'grid') {
        gridBtn.classList.add('active');
        listBtn.classList.remove('active');
        musicGrid.classList.remove('music-list');
    } else {
        listBtn.classList.add('active');
        gridBtn.classList.remove('active');
        musicGrid.classList.add('music-list');
    }
    
    // Перерендеиваем текущую сетку
    if (currentView === 'home') {
        renderGrid(lastSearchTracks, "Результаты");
    } else if (currentView === 'favs') {
        renderGrid(favorites, "Твоё Любимое");
    }
}

// ФУНКЦИИ ДЛЯ SHUFFLE
function updateShuffleButton() {
    const shuffleBtn = document.getElementById('shuffleBtn');
    if (isShuffleOn) {
        shuffleBtn.classList.add('active');
    } else {
        shuffleBtn.classList.remove('active');
    }
}

document.getElementById('shuffleBtn').onclick = () => {
    isShuffleOn = !isShuffleOn;
    localStorage.setItem('noir_shuffle', isShuffleOn);
    updateShuffleButton();
};

// ОБРАБОТЧИКИ КНОПОК ПЕРЕКЛЮЧЕНИЯ
document.getElementById('gridViewBtn').onclick = () => setViewMode('grid');
document.getElementById('listViewBtn').onclick = () => setViewMode('list');