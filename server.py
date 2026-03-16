from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
import yt_dlp
import asyncio
import uvicorn
import re
import os
import logging
from dotenv import load_dotenv

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Загрузка переменных окружения
load_dotenv()

app = FastAPI()

# 1. НАСТРОЙКА CORS — разрешаем твоему сайту (порт 5500) общаться с сервером
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://thin-carrots-strive.loca.lt/",
        "http://127.0.0.1:5500", 
        "http://localhost:5500",
        "http://127.0.0.1:8000",
        "http://localhost:8000",
        "https://lovvvery.github.io",
        "https://telegram.org",
        "https://web.telegram.org"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. СЕРВИНГ СТАТИКИ — теперь фронт будет доступен по корню
app.mount("/static", StaticFiles(directory="."), name="static")

# 3. МАРШРУТ ДЛЯ ОТДАЧИ index.html
@app.get("/index.html", response_class=HTMLResponse)
async def serve_index():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

# 4. МАРШРУТ ДЛЯ ОТДАЧИ index.html ПО КОРНЮ
@app.get("/index", response_class=HTMLResponse)
async def serve_index_root():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

# Настройки для поиска через yt-dlp
OPTS = {
    'quiet': True,
    'nocheckcertificate': True,
    'no_warnings': True,
    'extract_flat': True,
    'legacy_server_connect': True,
    'user_agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
}

def fix_cover(url):
    """Улучшаем качество обложек SoundCloud"""
    if url and 'sndcdn.com' in url:
        return re.sub(r'-t\d+x\d+|-large|-crop', '-t500x500', url)
    return url or 'https://via.placeholder.com/500?text=Noir'

# МАРШРУТ ДЛЯ ПОИСКА
@app.get("/search")
async def search(q: str):
    logger.info(f"Поиск: {q}")
    if not q or len(q.strip()) < 2:
        return {"tracks": [], "error": "Query too short"}
    
    def fetch():
        with yt_dlp.YoutubeDL(OPTS) as ydl:
            try:
                # Ищем только в SoundCloud для скорости
                logger.info(f"Извлечение данных для: {q}")
                t_data = ydl.extract_info(f"scsearch200Р:{q}", download=False)
                tracks = []
                for e in t_data.get('entries', []):
                    if e and e.get('title') and e.get('url'):
                        tracks.append({
                            "title": e.get("title"),
                            "artist": e.get("uploader") or "Unknown Artist",
                            "sc_url": e.get("url"),
                            "cover": fix_cover(e.get("thumbnails")[-1]['url'] if e.get("thumbnails") else None)
                        })
                logger.info(f"Найдено треков: {len(tracks)}")
                return {"tracks": tracks, "query": q}
            except Exception as e:
                logger.error(f"Ошибка поиска: {e}")
                return {"tracks": [], "error": str(e), "query": q}
    return await asyncio.to_thread(fetch)

# ПРОВЕРКА СОСТОЯНИЯ СЕРВЕРА
@app.get("/")
async def root():
    return {"status": "ok", "message": "SonicWave Server is running", "version": "1.0"}

# 5. МАРШРУТ ДЛЯ ОТДАЧИ index.html ПО КОРНЮ
@app.get("/", response_class=HTMLResponse)
async def serve_index_root():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

# 3. МАРШРУТ ДЛЯ ОТДАЧИ index.html
@app.get("/index.html", response_class=HTMLResponse)
async def serve_index():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

# 4. МАРШРУТ ДЛЯ ОТДАЧИ index.html ПО КОРНЮ
@app.get("/index", response_class=HTMLResponse)
async def serve_index_root():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

# МАРШРУТ ДЛЯ ПОЛУЧЕНИЯ ССЫЛКИ НА АУДИОПОТОК
@app.get("/get_url")
async def get_url(url: str):
    logger.info(f"Получение ссылки для: {url}")
    if not url:
        return {"real_url": None, "error": "No URL provided"}
    
    def fetch():
        with yt_dlp.YoutubeDL({**OPTS, 'format': 'bestaudio'}) as ydl:
            try:
                logger.info(f"Извлечение URL для: {url}")
                info = ydl.extract_info(url, download=False)
                audio_url = info.get("url")
                if audio_url:
                    logger.info(f"Успешно получен URL: {audio_url[:50]}...")
                return audio_url
            except Exception as e:
                logger.error(f"Ошибка получения URL: {e}")
                return None
    
    real_url = await asyncio.to_thread(fetch)
    return {"real_url": real_url, "original_url": url}

# ЗАПУСК
if __name__ == "__main__":
    uvicorn.run(
        "server:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )
