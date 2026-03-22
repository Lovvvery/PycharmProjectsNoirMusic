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
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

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

app.mount("/static", StaticFiles(directory="."), name="static")

@app.get("/index.html", response_class=HTMLResponse)
async def serve_index():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

@app.get("/index", response_class=HTMLResponse)
async def serve_index_root():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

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
    if not q or len(q.strip()) < 2:
        return {"tracks": [], "error": "Query too short"}
    
    def fetch():
        with yt_dlp.YoutubeDL(OPTS) as ydl:
            try:
                t_data = ydl.extract_info(f"scsearch200:{q}", download=False)
                tracks = []
                for e in t_data.get('entries', []):
                    if e and e.get('title') and e.get('url'):
                        tracks.append({
                            "title": e.get("title"),
                            "artist": e.get("uploader") or "Unknown Artist",
                            "sc_url": e.get("url"),
                            "cover": fix_cover(e.get("thumbnails")[-1]['url'] if e.get("thumbnails") else None)
                        })
                return {"tracks": tracks, "query": q}
            except Exception as e:
                return {"tracks": [], "error": str(e), "query": q}
    return await asyncio.to_thread(fetch)


@app.get("/")
async def root():
    return {"status": "ok", "message": "SonicWave Server is running", "version": "1.0"}

@app.get("/", response_class=HTMLResponse)
async def serve_index_root():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

@app.get("/index.html", response_class=HTMLResponse)
async def serve_index():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

@app.get("/index", response_class=HTMLResponse)
async def serve_index_root():
    with open("index.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

@app.get("/get_url")
async def get_url(url: str):
    if not url:
        return {"real_url": None, "error": "No URL provided"}
    
    def fetch():
        with yt_dlp.YoutubeDL({**OPTS, 'format': 'bestaudio'}) as ydl:
            try:
                info = ydl.extract_info(url, download=False)
                audio_url = info.get("url")
                return audio_url
            except Exception as e:
                return None
    
    real_url = await asyncio.to_thread(fetch)
    return {"real_url": real_url, "original_url": url}

if __name__ == "__main__":
    uvicorn.run(
        "server:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )
