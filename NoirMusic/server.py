from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import yt_dlp
import asyncio
import uvicorn
import re

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Оптимальные настройки для стабильной работы под Windows 11
OPTS = {
    'quiet': True,
    'nocheckcertificate': True,
    'no_warnings': True,
    'extract_flat': True,
    'legacy_server_connect': True,
    'user_agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
}

def fix_cover(url):
    if url and 'sndcdn.com' in url:
        return re.sub(r'-t\d+x\d+|-large|-crop', '-t500x500', url)
    return url or 'https://via.placeholder.com/500?text=Noir'

@app.get("/search")
async def search(q: str):
    def fetch():
        with yt_dlp.YoutubeDL(OPTS) as ydl:
            try:
                t_data = ydl.extract_info(f"scsearch200:{q}", download=False)
                tracks = [{"title": e.get("title"), "artist": e.get("uploader"), "sc_url": e.get("url"),
                           "cover": fix_cover(e.get("thumbnails")[-1]['url'] if e.get("thumbnails") else None)}
                          for e in t_data.get('entries', []) if e]
                return {"tracks": tracks}
            except Exception as e:
                print(f"Error: {e}")
                return {"tracks": []}
    return await asyncio.to_thread(fetch)

@app.get("/get_url")
async def get_url(url: str):
    def fetch():
        with yt_dlp.YoutubeDL({**OPTS, 'format': 'bestaudio'}) as ydl:
            try:
                return ydl.extract_info(url, download=False).get("url")
            except: return None
    return {"real_url": await asyncio.to_thread(fetch)}

if __name__ == "__main__":
    # Если порт 8000 занят, поменяй здесь на 8001
    uvicorn.run(app, host="127.0.0.1", port=8000)