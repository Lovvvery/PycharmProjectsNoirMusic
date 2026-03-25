const Telegram = window.Telegram?.WebApp;

function getApiBase() {
    if (Telegram && Telegram.initDataUnsafe && Telegram.initDataUnsafe.start_param) {
        return "http://127.0.0.1:8000";
    }
    
    if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
        return "http://127.0.0.1:8000";
    }
    
    return "http://127.0.0.1:8000";
}

const API_BASE = getApiBase();

function initTelegram() {
    if (Telegram) {
        Telegram.ready();
        Telegram.expand();  

        if (Telegram.MainButton) {
            Telegram.MainButton.setText('Начать');
            Telegram.MainButton.show();
        }
        
        Telegram.MainButton.onClick(() => {
        });
    }
}
initTelegram();

async function searchMusic(query) {
    if (!query) return;
    document.getElementById('loadingSpinner').style.display = 'flex';
    
    document.getElementById('resultsTitle').innerText = "Ищем...";
    
    try {
        console.log('Запрос к серверу:', `${API_BASE}/search?q=${encodeURIComponent(query)}`);
        const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`);
        
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const data = await res.json();
        console.log('Полученные данные:', data);
        
        allTracks = data.tracks || [];
        renderGrid(allTracks, "Результаты поиска");
        showSearchResults();
        
        if (allTracks.length === 0) {
            document.getElementById('resultsTitle').innerText = "Ничего не найдено";
            musicGrid.innerHTML = '<div style="text-align: center; color: #666; padding: 40px;">Попробуйте другой запрос</div>';
        }
    } catch (err) { 
        console.error("Ошибка сервера:", err);
        document.getElementById('resultsTitle').innerText = "Ошибка загрузки";
        musicGrid.innerHTML = `<div style="text-align: center; color: red; padding: 40px;">
            <p>Не удалось подключиться к серверу</p>
            <p>Проверьте, что сервер запущен на ${API_BASE}</p>
            <button onclick="location.reload()" style="padding: 10px 20px; background: var(--accent); color: white; border: none; border-radius: 5px; cursor: pointer;">Попробовать снова</button>
        </div>`;
    } finally {
        document.getElementById('loadingSpinner').style.display = 'none';
    }
}

const audio = new Audio();
audio.crossOrigin = "anonymous";
let isPlaying = false, currentTrackIndex = -1, allTracks = [], lastSearchTracks = [];
function loadFavoritesFromStorage() {
    try {
        const raw = localStorage.getItem('noir_favs');
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}
let favorites = loadFavoritesFromStorage();
let currentView = 'home';
let isShuffleOn = JSON.parse(localStorage.getItem('noir_shuffle')) || false;
let repeatMode = localStorage.getItem('noir_repeat') || 'off'; 
let currentTrackUrl = null;
let lastDeletedTrack = null;
let currentAlbum = null;
let albums = [];

let lastRecommendationsQuery = 'Popular';
let lastTrendingsQuery = 'Trending';
let lastPopularArtistsQuery = 'Popular';

function cacheTrackUrl(scUrl, audioUrl) {
    const cache = JSON.parse(localStorage.getItem('noir_url_cache')) || {};
    cache[scUrl] = audioUrl;
    localStorage.setItem('noir_url_cache', JSON.stringify(cache));
}

function getCachedUrl(scUrl) {
    const cache = JSON.parse(localStorage.getItem('noir_url_cache')) || {};
    return cache[scUrl] || null;
}

document.querySelectorAll('.view-all').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        const section = btn.getAttribute('data-section');
        let query = btn.getAttribute('data-query');
        
        if (section === 'recommendations') {
            query = lastRecommendationsQuery;
        } else if (section === 'trending') {
            query = lastTrendingsQuery;
        } else if (section === 'popular') {
            query = lastPopularArtistsQuery;
        }
        
        if (query) {
            searchMusic(query);
        }
    });
});

async function preloadNextTrack() {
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
        return;
    }
    
    const nextTrack = currentTracks[nextIndex];
    if (!nextTrack) return;
    
    if (getCachedUrl(nextTrack.sc_url)) return;
    
    try {
        const res = await fetch(`${API_BASE}/get_url?url=${encodeURIComponent(nextTrack.sc_url)}`);
        const data = await res.json();
        if (data.real_url) {
            cacheTrackUrl(nextTrack.sc_url, data.real_url);
        }
    } catch (e) { console.error('Preload error:', e); }
}

window.addEventListener('beforeunload', () => {
    localStorage.removeItem('noir_url_cache');
});

const playBtn = document.getElementById('playBtn');

function updateSearchNowPlayingPanel() {
    const panel = document.getElementById('searchNowPlaying');
    const view = document.getElementById('searchResultsView');
    if (!panel || !view || view.style.display === 'none') return;
    if (!currentTrackUrl) {
        panel.hidden = true;
        return;
    }
    const titleEl = document.getElementById('searchNowPlayingTitle');
    const artistEl = document.getElementById('searchNowPlayingArtist');
    const coverEl = document.getElementById('searchNowPlayingCover');
    const labelEl = document.getElementById('searchNowPlayingLabel');
    if (coverEl) {
        coverEl.src = playerCover.src || '';
        coverEl.alt = playerTitle.innerText || '';
    }
    if (titleEl) titleEl.textContent = playerTitle.innerText || '—';
    if (artistEl) artistEl.textContent = playerArtist.innerText || '—';
    if (labelEl) labelEl.textContent = audio.paused ? 'На паузе' : 'Сейчас играет';
    panel.hidden = false;
    panel.classList.toggle('search-now-playing--paused', audio.paused);
}

function syncPlayUiFromAudio() {
    isPlaying = !audio.paused;
    playBtn.innerHTML = isPlaying ? '<i class="ri-pause-fill"></i>' : '<i class="ri-play-fill"></i>';
    updateSearchNowPlayingPanel();
}

audio.addEventListener('play', syncPlayUiFromAudio);
audio.addEventListener('pause', syncPlayUiFromAudio);

async function toggleAudioPlayback() {
    if (!audio.src || !currentTrackUrl) return;
    if (audio.paused) {
        try {
            await audio.play();
        } catch (_) {
            /* нет жеста пользователя, ошибка декодирования и т.п. */
        }
    } else {
        audio.pause();
    }
}

const searchInput = document.getElementById('searchInput');
const searchInputHero = document.getElementById('searchInputHero');
const musicGrid = document.getElementById('musicGrid');
const progressFill = document.querySelector('.progress-fill');
const playerTitle = document.getElementById('playerTitle');
const playerArtist = document.getElementById('playerArtist');
const playerCover = document.getElementById('playerCover');
const playerCoverBtn = document.getElementById('playerCoverBtn');

function getCurrentPlayingTrack() {
    if (!currentTrackUrl) return null;
    try {
        const raw = localStorage.getItem('noir_current_track');
        if (raw) {
            const t = JSON.parse(raw);
            if (t && t.sc_url === currentTrackUrl) return t;
        }
    } catch (_) { /* ignore */ }
    const track = allTracks.find(tr => tr.sc_url === currentTrackUrl)
        || favorites.find(tr => tr.sc_url === currentTrackUrl)
        || lastSearchTracks.find(tr => tr.sc_url === currentTrackUrl);
    if (track) return track;
    return {
        sc_url: currentTrackUrl,
        title: playerTitle.innerText,
        artist: playerArtist.innerText,
        cover: (playerCover && playerCover.getAttribute('src')) || ''
    };
}

function openExpandedPlayerFromBar() {
    const t = getCurrentPlayingTrack();
    if (t) showTrackInfo(t);
}

if (playerCoverBtn) {
    playerCoverBtn.addEventListener('click', () => openExpandedPlayerFromBar());
    playerCoverBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openExpandedPlayerFromBar();
        }
    });
}

const searchNowPlaying = document.getElementById('searchNowPlaying');
if (searchNowPlaying) {
    searchNowPlaying.addEventListener('click', () => openExpandedPlayerFromBar());
    searchNowPlaying.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openExpandedPlayerFromBar();
        }
    });
}

window.onload = async () => {
    const savedVolume = localStorage.getItem('noir_volume');
    const volSlider = document.querySelector('.vol-slider');
    if (savedVolume) {
        volSlider.value = savedVolume;
        audio.volume = savedVolume / 100;
    }
    
    await loadHomePage();
    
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
                void audio.play().catch(() => {});
            }
            updateNowPlayingHighlight(savedTrack.sc_url);
        }
    }
    
    setViewMode(viewMode);
    
    updateShuffleButton();
    
    loadHomePage();
    
    if (Telegram) {
        document.addEventListener('touchstart', function() {}, { passive: true });
        document.addEventListener('touchmove', function() {}, { passive: true });
        
        const buttons = document.querySelectorAll('button, .track-card, .category-card');
        buttons.forEach(btn => {
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
            }, { passive: false });
        });
    }
};

function showSearchResults() {
    document.getElementById('homeView').style.display = 'none';
    document.getElementById('searchResultsView').style.display = 'block';
    updateSearchNowPlayingPanel();
}

function showHome() {
    document.getElementById('homeView').style.display = 'block';
    document.getElementById('searchResultsView').style.display = 'none';
}

async function loadHomePage() {
    await loadRecommendations();
    await loadTrendings();
    await loadPopularArtists();
}

const genresList = [
    'Рэп', 'Трэп', 'Рок', 'Попрок',
    'Хип-хоп', 'Метал', 'Поп', 'Инди',
    'Электро', 'Дабстеп', 'Фанк', 'Соул',
    'Джаз', 'Блюз', 'Кантри', 'Фолк'
];

async function loadRecommendations() {
    const query = `${genresList[Math.floor(Math.random() * 4)]} лучшие`;
    lastRecommendationsQuery = query;
    await loadSectionTracks(query, 'recTracks', '✨ Рекомендации для вас');
}

async function loadTrendings() {
    const query = `${genresList[Math.floor(Math.random() * genresList.length)]} топ`;
    lastTrendingsQuery = query;
    await loadSectionTracks(query, 'trendTracks', '🔥 Сейчас в тренде');
}

async function loadPopularArtists() {
    const genres = ['Синтпоп', 'Психоделический рок', 'Минимализм', 'Амбиэнт', 'Пост-рок', 'Экспериментальный'];
    const query = genres[Math.floor(Math.random() * genres.length)];
    lastPopularArtistsQuery = query;
    await loadSectionTracks(query, 'artistTracks', '🎤 Популярные артисты');
}

async function loadSectionTracks(query, elementId, title = '') {
    try {
        const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        const tracks = data.tracks ? data.tracks.slice(0, 6) : [];
        
        const container = document.getElementById(elementId);
        if (!container || document.getElementById('homeView').style.display === 'none') {
            return;
        }
        
        container.innerHTML = '';
        
        tracks.forEach(track => {
            const card = document.createElement('div');
            card.className = 'track-card';
            card.dataset.scUrl = track.sc_url;
            card.innerHTML = `
                <img src="${track.cover}">
                <div class="track-info">
                    <h3>${track.title}</h3>
                    <p class="track-artist" data-artist="${track.artist}">${track.artist}</p>
                </div>
            `;
            
            card.onclick = (e) => {
                allTracks = data.tracks || [];
                const idx = allTracks.findIndex(t => t.sc_url === track.sc_url);
                currentTrackIndex = idx !== -1 ? idx : 0;
                playTrack(track);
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
        const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        allTracks = data.tracks || [];
        lastSearchTracks = [...allTracks];
        currentView = 'home';
        document.getElementById('navHome').classList.add('active');
        document.getElementById('navFavs').classList.remove('active');
        currentTrackIndex = -1;
        
        // Группируем треки по альбомам
        albums = groupTracksByAlbum(allTracks);
        
        // Отображаем результаты с разделением на синглы и альбомы
        renderSearchResultsWithAlbums(allTracks, albums, query);
        showSearchResults();
    } catch (err) { console.error(err); }
    finally {
        document.getElementById('loadingSpinner').style.display = 'none';
    }
}

function groupTracksByAlbum(tracks) {
    const albumGroups = new Map();
    
    tracks.forEach(track => {
        // Пытаемся определить альбом по названию трека
        const albumInfo = extractAlbumInfo(track.title, track.artist);
        
        if (albumInfo.isAlbum) {
            const key = `${track.artist}-${albumInfo.albumName}`;
            if (!albumGroups.has(key)) {
                albumGroups.set(key, {
                    artist: track.artist,
                    albumName: albumInfo.albumName,
                    tracks: [],
                    cover: track.cover,
                    releaseYear: albumInfo.year || null
                });
            }
            albumGroups.get(key).tracks.push(track);
        }
    });
    
    return Array.from(albumGroups.values());
}

function extractAlbumInfo(title, artist) {
    // Простой алгоритм определения альбома по названию
    const titleLower = title.toLowerCase();
    const artistLower = artist.toLowerCase();
    
    // Паттерны для определения альбомов
    const albumPatterns = [
        /альбом\s+['"](.*?)['"]/i,
        /альбом\s+(\S+)/i,
        /album\s+['"](.*?)['"]/i,
        /album\s+(\S+)/i,
        /ep\s+['"](.*?)['"]/i,
        /ep\s+(\S+)/i,
        /мини-альбом\s+['"](.*?)['"]/i,
        /мини-альбом\s+(\S+)/i,
        /(\d{4})\s*-\s*(.+)/i,
        /(.+)\s*-\s*(\d{4})/i
    ];
    
    for (const pattern of albumPatterns) {
        const match = title.match(pattern);
        if (match) {
            let albumName = match[1] || match[2];
            let year = null;
            
            // Извлекаем год, если он есть
            const yearMatch = title.match(/(\d{4})/);
            if (yearMatch) {
                year = yearMatch[1];
            }
            
            // Очищаем название альбома от лишних символов
            albumName = albumName.replace(/['"]/g, '').trim();
            
            return {
                isAlbum: true,
                albumName: albumName,
                year: year
            };
        }
    }
    
    // Проверяем, не является ли это частью альбома по названию
    if (titleLower.includes('track') || titleLower.includes('трек') || 
        titleLower.includes('часть') || titleLower.includes('part')) {
        return {
            isAlbum: true,
            albumName: title.replace(/(track|трек|часть|part)\s*\d+/i, '').trim(),
            year: null
        };
    }
    
    return { isAlbum: false, albumName: null, year: null };
}

function renderSearchResultsWithAlbums(tracks, albums, query) {
    musicGrid.innerHTML = '';
    
    // Сохраняем глобальные переменные для доступа из других функций
    window.currentSearchTracks = tracks;
    window.currentAlbums = albums;
    
    // Сначала отображаем синглы (ограничиваем 20 штук)
    const singles = tracks.filter(track => {
        const albumInfo = extractAlbumInfo(track.title, track.artist);
        return !albumInfo.isAlbum;
    });
    
    if (singles.length > 0) {
        const singlesSection = document.createElement('div');
        singlesSection.className = 'results-section singles-section';
        singlesSection.innerHTML = `
            <div class="section-header">
                <h3>🎵 Синглы</h3>
                <span class="section-count">${singles.length}</span>
            </div>
        `;
        
        const singlesContainer = document.createElement('div');
        singlesContainer.className = 'music-grid';
        
        // Показываем только первые 20 синглов
        const displayedSingles = singles.slice(0, 20);
        
        displayedSingles.forEach((track, index) => {
            const card = document.createElement('div');
            card.className = 'track-card';
            card.dataset.scUrl = track.sc_url;
            
            card.innerHTML = `
                <img src="${track.cover}" alt="">
                <div class="track-info">
                    <h3>${track.title}</h3>
                    <p class="track-artist" data-artist="${track.artist}">${track.artist}</p>
                </div>
            `;
            
            card.onclick = (e) => {
                if (e.target.classList.contains('track-artist')) return;
                const trackIdx = tracks.findIndex(t => t.sc_url === track.sc_url);
                currentTrackIndex = trackIdx !== -1 ? trackIdx : index;
                playTrack(track);
            };
            
            const artistEl = card.querySelector('.track-artist');
            artistEl.onclick = (e) => {
                e.stopPropagation();
                searchMusic(track.artist);
            };
            
            singlesContainer.appendChild(card);
        });
        
        // Добавляем кнопку "Все синглы" если синглов больше 20
        if (singles.length > 20) {
            const viewAllBtn = document.createElement('div');
            viewAllBtn.className = 'view-all-container';
            viewAllBtn.innerHTML = `
                <button class="view-all-btn" onclick="showAllSingles()">
                    Все синглы (${singles.length - 20} еще)
                </button>
            `;
            singlesContainer.appendChild(viewAllBtn);
        }
        
        singlesSection.appendChild(singlesContainer);
        musicGrid.appendChild(singlesSection);
    }
    
    // Затем отображаем альбомы (всегда в сетке)
    if (albums.length > 0) {
        const albumsSection = document.createElement('div');
        albumsSection.className = 'results-section albums-section';
        albumsSection.innerHTML = `
            <div class="section-header">
                <h3>💿 Альбомы</h3>
                <span class="section-count">${albums.length}</span>
            </div>
        `;
        
        const albumsContainer = document.createElement('div');
        albumsContainer.className = 'albums-grid';
        
        albums.forEach(album => {
            const card = document.createElement('div');
            card.className = 'album-card';
            card.onclick = () => window.openAlbumModal(album);
            
            const cover = document.createElement('div');
            cover.className = 'album-cover';
            
            const img = document.createElement('img');
            img.src = album.cover || '/static/default-cover.jpg';
            img.alt = album.title;
            img.onerror = () => img.src = '/static/default-cover.jpg';
            
            const overlay = document.createElement('div');
            overlay.className = 'album-overlay';
            
            const playBtn = document.createElement('button');
            playBtn.className = 'play-album-btn';
            playBtn.innerHTML = '<i class="ri-play-fill"></i>';
            playBtn.onclick = (e) => {
                e.stopPropagation();
                playAlbum(album);
            };
            
            overlay.appendChild(playBtn);
            cover.appendChild(img);
            cover.appendChild(overlay);
            
            const info = document.createElement('div');
            info.className = 'album-info';
            
            const titleEl = document.createElement('h4');
            titleEl.textContent = album.albumName;
            
            const artistEl = document.createElement('p');
            artistEl.textContent = album.artist;
            
            const trackCount = document.createElement('span');
            trackCount.className = 'track-count';
            trackCount.textContent = `${album.tracks.length} треков`;
            
            info.appendChild(titleEl);
            info.appendChild(artistEl);
            info.appendChild(trackCount);
            
            card.appendChild(cover);
            card.appendChild(info);
            albumsContainer.appendChild(card);
        });
        
        albumsSection.appendChild(albumsContainer);
        musicGrid.appendChild(albumsSection);
    }
    
    // Обновляем заголовок
    const title = albums.length > 0 && singles.length > 0 
        ? `Результаты: ${albums.length} альбомов, ${singles.length} синглов` 
        : albums.length > 0 
            ? `Результаты: ${albums.length} альбомов` 
            : `Результаты: ${singles.length} синглов`;
    
    document.getElementById('resultsTitle').innerText = title;
}

function playAlbum(album) {
    currentAlbum = album;
    allTracks = [...album.tracks];
    currentTrackIndex = 0;
    
    // Сортируем треки по названию для последовательного воспроизведения
    allTracks.sort((a, b) => {
        const aNum = parseInt(a.title.match(/\d+/)?.[0] || '0');
        const bNum = parseInt(b.title.match(/\d+/)?.[0] || '0');
        return aNum - bNum;
    });
    
    playTrack(allTracks[0]);
    
    // Обновляем информацию в плеере
    playerTitle.innerText = `Альбом: ${album.albumName}`;
    playerArtist.innerText = album.artist;
    playerCover.src = album.cover;
}

function showAlbumDetails(album) {
    const modal = document.createElement('div');
    modal.className = 'album-modal';
    modal.innerHTML = `
        <div class="modal-backdrop"></div>
        <div class="modal-content album-details">
            <button class="modal-close">×</button>
            <div class="album-header">
                <div class="album-cover-large">
                    <img src="${album.cover}" alt="${album.albumName}">
                </div>
                <div class="album-meta">
                    <h2>${album.albumName}</h2>
                    <p class="album-artist">${album.artist}</p>
                    <div class="album-stats">
                        <span>${album.tracks.length} треков</span>
                    </div>
                    <button class="play-all-btn" onclick="window.playAlbum(${JSON.stringify(album).replace(/"/g, '"')})">
                        <i class="ri-play-fill"></i> Слушать весь альбом
                    </button>
                </div>
            </div>
            <div class="album-tracks">
                <h3><i class="ri-music-2-line"></i> Треки</h3>
                <div class="tracks-list">
                    ${album.tracks.map((track, index) => `
                        <div class="track-item" onclick="window.playTrackFromAlbum(${JSON.stringify(track).replace(/"/g, '"')}, ${index})">
                            <div class="track-info">
                                <span class="track-number">${index + 1}</span>
                                <div>
                                    <div class="track-title">${track.title}</div>
                                    <div class="track-artist">${track.artist}</div>
                                </div>
                            </div>
                            <button class="track-play-btn" onclick="event.stopPropagation(); window.playTrackFromAlbum(${JSON.stringify(track).replace(/"/g, '"')}, ${index})">
                                <i class="ri-play-fill"></i>
                            </button>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('.modal-close').onclick = () => modal.remove();
    modal.querySelector('.modal-backdrop').onclick = () => modal.remove();
}

function playTrackFromAlbum(track, index) {
    currentTrackIndex = index;
    playTrack(track);
}

function showAllSingles() {
    // Используем глобальные переменные, сохраненные в renderSearchResultsWithAlbums
    const tracks = window.currentSearchTracks || lastSearchTracks;
    const albums = window.currentAlbums || [];
    
    if (!tracks) return;
    
    musicGrid.innerHTML = '';
    
    const singles = tracks.filter(track => {
        const albumInfo = extractAlbumInfo(track.title, track.artist);
        return !albumInfo.isAlbum;
    });
    
    if (singles.length === 0) {
        musicGrid.innerHTML = '<div style="text-align:center; color:#666; padding:40px;">Синглы не найдены</div>';
        document.getElementById('resultsTitle').innerText = 'Все синглы (0)';
        return;
    }
    
    const singlesSection = document.createElement('div');
    singlesSection.className = 'results-section singles-section';
    singlesSection.innerHTML = `
        <div class="section-header">
            <h3>🎵 Все синглы</h3>
            <span class="section-count">${singles.length}</span>
        </div>
    `;
    
    const singlesContainer = document.createElement('div');
    singlesContainer.className = 'music-grid';
    
        singles.forEach((track, index) => {
            const card = document.createElement('div');
            card.className = 'track-card';
            
            card.innerHTML = `
                <img src="${track.cover}">
                <div class="track-info">
                    <h3>${track.title}</h3>
                    <p class="track-artist" data-artist="${track.artist}">${track.artist}</p>
                </div>
            `;
            
            card.onclick = (e) => {
                const trackIdx = tracks.findIndex(t => t.sc_url === track.sc_url);
                currentTrackIndex = trackIdx !== -1 ? trackIdx : index;
                playTrack(track);
            };
            
            const artistEl = card.querySelector('.track-artist');
            artistEl.onclick = (e) => {
                e.stopPropagation();
                searchMusic(track.artist);
            };
            
            singlesContainer.appendChild(card);
        });
    
    singlesSection.appendChild(singlesContainer);
    musicGrid.appendChild(singlesSection);
    
    // Обновляем заголовок
    document.getElementById('resultsTitle').innerText = `Все синглы (${singles.length})`;
}

// Глобальные функции для альбомов
window.openAlbumModal = function(album) {
    const modal = document.createElement('div');
    modal.className = 'album-modal';
    modal.innerHTML = `
        <div class="modal-backdrop"></div>
        <div class="modal-content">
            <button class="modal-close">×</button>
            <div class="album-header">
                <div class="album-cover-large">
                    <img src="${album.cover}" alt="${album.albumName}">
                    <div class="album-overlay">
                        <button class="play-album-btn-large" onclick="window.playAlbum(${JSON.stringify(album).replace(/"/g, '"')})">
                            <i class="ri-play-fill"></i>
                        </button>
                    </div>
                </div>
                <div class="album-meta">
                    <h2>${album.albumName}</h2>
                    <p class="album-artist">${album.artist}</p>
                    <div class="album-stats">
                        <span>${album.tracks.length} треков</span>
                    </div>
                    <button class="play-all-btn" onclick="window.playAlbum(${JSON.stringify(album).replace(/"/g, '"')})">
                        <i class="ri-play-fill"></i> Слушать весь альбом
                    </button>
                </div>
            </div>
            <div class="album-tracks">
                <h3><i class="ri-music-2-line"></i> Треки</h3>
                <div class="tracks-list">
                    ${album.tracks.map((track, index) => `
                        <div class="track-item" onclick="window.playTrackFromAlbum(${JSON.stringify(track).replace(/"/g, '"')}, ${index})">
                            <div class="track-info">
                                <span class="track-number">${index + 1}</span>
                                <div>
                                    <div class="track-title">${track.title}</div>
                                    <div class="track-artist">${track.artist}</div>
                                </div>
                            </div>
                            <button class="track-play-btn" onclick="event.stopPropagation(); window.playTrackFromAlbum(${JSON.stringify(track).replace(/"/g, '"')}, ${index})">
                                <i class="ri-play-fill"></i>
                            </button>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('.modal-close').onclick = () => modal.remove();
    modal.querySelector('.modal-backdrop').onclick = () => modal.remove();
};

window.playAlbum = function(album) {
    currentAlbum = album;
    allTracks = [...album.tracks];
    currentTrackIndex = 0;
    
    // Сортируем треки по названию для последовательного воспроизведения
    allTracks.sort((a, b) => {
        const aNum = parseInt(a.title.match(/\d+/)?.[0] || '0');
        const bNum = parseInt(b.title.match(/\d+/)?.[0] || '0');
        return aNum - bNum;
    });
    
    playTrack(allTracks[0]);
    
    // Обновляем информацию в плеере
    playerTitle.innerText = `Альбом: ${album.albumName}`;
    playerArtist.innerText = album.artist;
    playerCover.src = album.cover;
};

window.playTrackFromAlbum = function(track, index) {
    currentTrackIndex = index;
    playTrack(track);
};

function renderGrid(tracks, title) {
    musicGrid.innerHTML = '';
    
    tracks.forEach((t, i) => {
        const card = document.createElement('div');
        card.className = 'track-card';
        card.dataset.scUrl = t.sc_url;
        
        card.innerHTML = `
            <img src="${t.cover}" alt="">
            <div class="track-info">
                <h3>${t.title}</h3>
                <p class="track-artist" data-artist="${t.artist}">${t.artist}</p>
            </div>
        `;
        
        card.onclick = (e) => {
            if (e.target.classList.contains('track-artist')) return;
            const trackIdx = allTracks.findIndex(track => track.sc_url === t.sc_url);
            currentTrackIndex = trackIdx !== -1 ? trackIdx : i;
            playTrack(t);
        };
        
        const artistEl = card.querySelector('.track-artist');
        artistEl.onclick = (e) => {
            e.stopPropagation();
            searchMusic(t.artist);
        };
        
        musicGrid.appendChild(card);
    });
    document.getElementById('resultsTitle').innerText = title;
    
    if (currentTrackIndex !== -1 && allTracks[currentTrackIndex]) {
        updateNowPlayingHighlight(allTracks[currentTrackIndex].sc_url);
    }
}

function showTrackInfo(track) {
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
                
                <!-- СИНХРОНИЗИРОВАННЫЙ ПЛЕЕР -->
                <div class="modal-player">
                    <div class="modal-controls">
                        <button class="modal-btn-prev" id="modalPrevBtn">
                            <i class="ri-skip-back-fill"></i>
                        </button>
                        <button class="modal-play-btn" id="modalPlayBtn">
                            <i class="ri-play-fill"></i>
                        </button>
                        <button class="modal-btn-next" id="modalNextBtn">
                            <i class="ri-skip-forward-fill"></i>
                        </button>
                    </div>
                    
                    <div class="modal-progress-container">
                        <span class="modal-current-time">0:00</span>
                        <div class="modal-progress-bar">
                            <div class="modal-progress-fill"></div>
                        </div>
                        <span class="modal-total-time">0:00</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('.modal-close').onclick = () => modal.remove();
    modal.querySelector('.modal-backdrop').onclick = () => modal.remove();
    
    const modalPlayBtn = modal.querySelector('#modalPlayBtn');
    const modalPrevBtn = modal.querySelector('#modalPrevBtn');
    const modalNextBtn = modal.querySelector('#modalNextBtn');
    const modalProgressBar = modal.querySelector('.modal-progress-bar');
    const modalProgressFill = modal.querySelector('.modal-progress-fill');
    const modalCurrentTime = modal.querySelector('.modal-current-time');
    const modalTotalTime = modal.querySelector('.modal-total-time');
    

    const updateModalUI = () => {

        if (isPlaying) {
            modalPlayBtn.innerHTML = '<i class="ri-pause-fill"></i>';
        } else {
            modalPlayBtn.innerHTML = '<i class="ri-play-fill"></i>';
        }
        
        if (audio.duration) {
            const percent = (audio.currentTime / audio.duration) * 100;
            modalProgressFill.style.width = percent + '%';
            
            const currentMins = Math.floor(audio.currentTime / 60);
            const currentSecs = Math.floor(audio.currentTime % 60);
            modalCurrentTime.innerText = currentMins + ':' + (currentSecs < 10 ? '0' : '') + currentSecs;
            
            const totalMins = Math.floor(audio.duration / 60);
            const totalSecs = Math.floor(audio.duration % 60);
            modalTotalTime.innerText = totalMins + ':' + (totalSecs < 10 ? '0' : '') + totalSecs;
        }
    };
    
    modalPlayBtn.onclick = () => {
        void toggleAudioPlayback().then(() => updateModalUI());
    };
    
    modalPrevBtn.onclick = () => {
        document.getElementById('prevBtn').click();
        updateModalUI();
    };
    
    modalNextBtn.onclick = () => {
        document.getElementById('nextBtn').click();
        updateModalUI();
    };
    
    modalProgressBar.onclick = (e) => {
        const rect = modalProgressBar.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        audio.currentTime = percent * audio.duration;
    };
    
    let lastModalTrackUrl = track.sc_url;
    const modalCover = modal.querySelector('.modal-cover img');
    const modalTitle = modal.querySelector('.modal-info h2');
    const modalArtist = modal.querySelector('.modal-artist');
    
    const updateTrackInfo = () => {
        if (currentTrackUrl !== lastModalTrackUrl) {
            let newTrack = allTracks.find(t => t.sc_url === currentTrackUrl);
            if (!newTrack) newTrack = favorites.find(t => t.sc_url === currentTrackUrl);
            if (!newTrack) newTrack = lastSearchTracks.find(t => t.sc_url === currentTrackUrl);
            
            if (newTrack) {
                lastModalTrackUrl = currentTrackUrl;
                modalCover.src = newTrack.cover;
                modalTitle.innerText = newTrack.title;
                modalArtist.innerText = newTrack.artist;
            }
        }
    };
    
    const updateInterval = setInterval(() => {
        if (!document.body.contains(modal)) {
            clearInterval(updateInterval);
        } else {
            updateModalUI();
            updateTrackInfo();
        }
    }, 100);
    
    updateModalUI();
}

async function playTrack(track) {
    playerTitle.innerText = "Загрузка...";
    try {
        let audioUrl = getCachedUrl(track.sc_url);
        
        if (!audioUrl) {
            const res = await fetch(`${API_BASE}/get_url?url=${encodeURIComponent(track.sc_url)}`);
            const data = await res.json();
            audioUrl = data.real_url;
            if (audioUrl) {
                cacheTrackUrl(track.sc_url, audioUrl);
            }
        }
        
        if (audioUrl) {
            audio.src = audioUrl;
            playerTitle.innerText = track.title;
            playerArtist.innerText = track.artist;
            playerCover.src = track.cover;
            currentTrackUrl = track.sc_url;
            updateSearchNowPlayingPanel();
            try {
                await audio.play();
            } catch (_) {
                syncPlayUiFromAudio();
            }
            updateLikeIcon(track.sc_url);
            localStorage.setItem('noir_current_track', JSON.stringify(track));
            localStorage.setItem('noir_was_playing', 'true');
            updateNowPlayingHighlight(track.sc_url);
            preloadNextTrack();
        }
    } catch (e) { playerTitle.innerText = "Ошибка"; }
}

playBtn.onclick = () => {
    void toggleAudioPlayback();
};

document.getElementById('nextBtn').onclick = () => {
    if (isShuffleOn) {
        const randomIndex = Math.floor(Math.random() * allTracks.length);
        currentTrackIndex = randomIndex;
        playTrack(allTracks[currentTrackIndex]);
    } else {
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

const volSlider = document.querySelector('.vol-slider');
volSlider.oninput = (e) => {
    audio.volume = e.target.value / 100;
    localStorage.setItem('noir_volume', e.target.value);
};

const likeBtn = document.getElementById('likeBtn');
likeBtn.onclick = () => {
    if (!currentTrackUrl) return;
    let track = allTracks.find(t => t.sc_url === currentTrackUrl);
    if (!track) track = favorites.find(t => t.sc_url === currentTrackUrl);
    if (!track) track = lastSearchTracks.find(t => t.sc_url === currentTrackUrl);
    if (!track && lastDeletedTrack && lastDeletedTrack.track.sc_url === currentTrackUrl) {
        track = lastDeletedTrack.track;
    }
    if (!track) return;
    
    const idx = favorites.findIndex(f => f.sc_url === track.sc_url);
    if (idx === -1) {
        favorites.unshift(track);
        lastDeletedTrack = null;
    } else {
        favorites.splice(idx, 1);
    }
    localStorage.setItem('noir_favs', JSON.stringify(favorites));
    updateLikeIcon(track.sc_url);
    if (currentView === 'favs') {
        allTracks = [...favorites]; 
        renderGrid(favorites, "Моя музыка");
    }
};

function showUndoNotification(track) {
    console.log('Creating undo notification for:', track.title);
    
    const oldNotif = document.querySelector('.undo-notification');
    if (oldNotif) oldNotif.remove();
    
    const notif = document.createElement('div');
    notif.className = 'undo-notification';
    notif.innerHTML = `
        <span>🗑️ Трек удален</span>
        <button id="undoBtn">Отменить</button>
    `;
    
    notif.classList.add('show');
    
    document.body.appendChild(notif);
    console.log('Notification added to DOM');
    
    let undoTimeout;
    const undoBtn = notif.querySelector('#undoBtn');
    
    undoBtn.onclick = () => {
        console.log('Undo clicked');
        if (lastDeletedTrack) {
            const deletedTrack = lastDeletedTrack.track;
            favorites.unshift(deletedTrack);
            localStorage.setItem('noir_favs', JSON.stringify(favorites));
            
            if (currentView === 'favs') {
                allTracks = [...favorites];
                renderGrid(favorites, "Избранное");
            }
            
            lastDeletedTrack = null;
        }
        clearTimeout(undoTimeout);
        notif.remove();
    };
    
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
    document.querySelectorAll('.track-card.now-playing').forEach(card => {
        card.classList.remove('now-playing');
    });
    
    document.querySelectorAll('.track-card').forEach(card => {
        if (card.dataset.scUrl === trackUrl) {
            card.classList.add('now-playing');
        }
    });
}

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
    allTracks = [...favorites]; 
    currentTrackIndex = -1; 
    renderGrid(favorites, "Избранное");
};


document.getElementById('downloadBtn').onclick = () => {
    if (!audio.src) return;
    const a = document.createElement('a');
    a.href = audio.src;
    a.download = `${playerTitle.innerText}.mp3`;
    a.click();
};

searchInput.onkeypress = (e) => { if (e.key === 'Enter') searchMusic(searchInput.value); };
searchInputHero.onkeypress = (e) => { if (e.key === 'Enter') searchMusic(searchInputHero.value); };

playerArtist.onclick = () => {
    if (playerArtist.innerText && playerArtist.innerText !== '...') {
        searchMusic(playerArtist.innerText);
    }
};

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
    renderGrid(favorites, "Избранное");
};

document.getElementById('catPopular').onclick = () => {
    searchMusic('Популярное');
};

document.getElementById('catGenres').onclick = () => {
    searchMusic('Электро');
};

audio.ontimeupdate = () => {
    const pct = (audio.currentTime / audio.duration) * 100 || 0;
    progressFill.style.width = pct + '%';
    const fmt = (t) => Math.floor(t / 60) + ":" + Math.floor(t % 60).toString().padStart(2, '0');
    document.getElementById('currTime').innerText = fmt(audio.currentTime);
    if (audio.duration) document.getElementById('totalTime').innerText = fmt(audio.duration);
    localStorage.setItem('noir_track_time', audio.currentTime);
    localStorage.setItem('noir_was_playing', isPlaying);
};

const progressBar = document.querySelector('.progress-bar');
progressBar.onclick = (e) => {
    if (!audio.duration) return;
    const rect = progressBar.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    audio.currentTime = percent * audio.duration;
};

audio.onended = () => {
    if (repeatMode === 'one') {
        audio.currentTime = 0;
        audio.play();
        return;
    }
    
    if (isShuffleOn) {
        const randomIndex = Math.floor(Math.random() * allTracks.length);
        currentTrackIndex = randomIndex;
        playTrack(allTracks[currentTrackIndex]);
    } else {
        if (currentTrackIndex < allTracks.length - 1) {
            currentTrackIndex++;
            playTrack(allTracks[currentTrackIndex]);
        } else if (repeatMode === 'all') {
            currentTrackIndex = 0;
            playTrack(allTracks[currentTrackIndex]);
        } else {
            syncPlayUiFromAudio();
        }
    }
};


function updateShuffleButton() {
    const shuffleBtn = document.getElementById('shuffleBtn');
    if (isShuffleOn) {
        shuffleBtn.classList.add('active');
    } else {
        shuffleBtn.classList.remove('active');
    }
}

function updateRepeatButton() {
    const repeatBtn = document.getElementById('repeatBtn');
    const repeatBadge = document.getElementById('repeatBadge');
    repeatBtn.classList.remove('repeat-one');
    
    if (repeatMode === 'off') {
        repeatBtn.classList.remove('active');
        repeatBadge.style.display = 'none';
    } else if (repeatMode === 'all') {
        repeatBtn.classList.add('active');
        repeatBadge.style.display = 'none';
    } else if (repeatMode === 'one') {
        repeatBtn.classList.add('active', 'repeat-one');
        repeatBadge.style.display = 'flex';
    }
}

document.getElementById('shuffleBtn').onclick = () => {
    isShuffleOn = !isShuffleOn;
    localStorage.setItem('noir_shuffle', isShuffleOn);
    updateShuffleButton();
};

document.getElementById('repeatBtn').onclick = () => {
    if (repeatMode === 'off') {
        repeatMode = 'all';
    } else if (repeatMode === 'all') {
        repeatMode = 'one';
    } else {
        repeatMode = 'off';
    }
    localStorage.setItem('noir_repeat', repeatMode);
    updateRepeatButton();
};
 
