# Настройка для GitHub Pages

## Быстрый старт для GitHub Pages

### 1. Подготовка репозитория

1. Убедитесь, что все файлы в корне репозитория:
```
NoirMusic/
├── index.html
├── app.js
├── style.css
├── server.py
├── telegram_bot.py
├── .env.example
├── .env
├── README.md
└── LOCAL_SETUP.md
```

2. Включите GitHub Pages в настройках репозитория:
   - Settings → Pages → Source: `main` branch

### 2. Настройка Telegram бота для GitHub Pages

1. **Получите токен у [@BotFather](https://t.me/BotFather)**
2. **Настройте Mini App:**
   - `/mybots` → ваш бот → Bot Features → Web App
   - URL: `https://lovvvery.github.io/my-tg-app/`

3. **Обновите .env файл:**
```env
TELEGRAM_BOT_TOKEN=ваш_токен_бота
WEB_APP_URL=https://lovvvery.github.io/my-tg-app/
SERVER_HOST=127.0.0.1
SERVER_PORT=8000
DEBUG=false
```

### 3. Запуск локального сервера

```bash
# Установите зависимости
pip install fastapi uvicorn yt-dlp python-dotenv telebot

# Запустите сервер
uvicorn server:app --host 127.0.0.1 --port 8000 --reload

# В новом терминале запустите бота
python telegram_bot.py
```

### 4. Тестирование

1. **Через Webogram (рекомендуется):**
   - Откройте [https://webogram.org/](https://webogram.org/)
   - Авторизуйтесь
   - Найдите вашего бота
   - Напишите `/start`
   - Нажмите "🎵 Открыть SonicWave"

2. **Через реальный Telegram:**
   - Нужен HTTPS (GitHub Pages уже предоставляет)
   - Напишите боту `/start`
   - Нажмите кнопку Mini App

## Важные моменты

### CORS настройки
Сервер уже настроен на работу с GitHub Pages:
```python
allow_origins=[
    "https://telegram.org", 
    "https://web.telegram.org", 
    "https://lovvvery.github.io",
    "https://your-domain.com",
    "http://localhost:8000"
]
```

### Base href
В `index.html` добавлен:
```html
<base href="/">
```

### Относительные пути
Все ссылки на CSS и JS используют относительные пути:
```html
<link rel="stylesheet" href="style.css">
<script src="app.js"></script>
```

## Решение проблем

### Проблема: "File not found"
**Решение:** Убедитесь, что файлы лежат в корне репозитория, а не в папке NoirMusic.

### Проблема: CORS ошибки
**Решение:** Проверьте, что в `server.py` добавлен ваш домен GitHub Pages.

### Проблема: Mini App не загружается
**Решение:** 
1. Проверьте URL в настройках бота
2. Убедитесь, что GitHub Pages активирован
3. Подождите 5-10 минут после публикации

### Проблема: Запросы к серверу не работают
**Решение:** 
1. Убедитесь, что локальный сервер запущен
2. Проверьте CORS настройки
3. Проверьте URL в fetch запросах

## Для продакшена

### 1. Развертывание сервера
Для реального использования нужно развернуть сервер где-то:
- Heroku
- Railway
- Vercel (с функциями)
- DigitalOcean
- AWS

### 2. Обновление URL
После развертывания сервера:
1. Обновите `WEB_APP_URL` в `.env`
2. Обновите URL в настройках бота
3. Обновите CORS в `server.py`

### 3. Пример для Heroku

1. Создайте `Procfile`:
```
web: uvicorn server:app --host 0.0.0.0 --port $PORT
worker: python telegram_bot.py
```

2. Создайте `requirements.txt`:
```
fastapi
uvicorn
yt-dlp
python-dotenv
telebot
```

3. Разверните на Heroku и получите URL вида: `https://your-app.herokuapp.com`

4. Обновите настройки:
```env
WEB_APP_URL=https://your-app.herokuapp.com
```

## Полезные ссылки

- [GitHub Pages Documentation](https://docs.github.com/en/pages)
- [Telegram Bot API](https://core.telegram.org/bots/api)
- [Telegram Web Apps](https://core.telegram.org/bots/webapps)
- [FastAPI Deployment](https://fastapi.tiangolo.com/deployment/)

Теперь ваш SonicWave должен работать на GitHub Pages! 🚀