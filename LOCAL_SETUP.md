# Локальная настройка SonicWave для Telegram Mini Apps

## Быстрый старт (5 минут)

### 1. Подготовка окружения

```bash
# Перейдите в папку проекта
cd NoirMusic

# Создайте виртуальное окружение (опционально, но рекомендуется)
python -m venv .venv
source .venv/bin/activate  # Linux/Mac
# или
.venv\Scripts\activate     # Windows

# Установите зависимости
pip install fastapi uvicorn yt-dlp python-dotenv telebot
```

### 2. Настройка переменных окружения

Отредактируйте файл `.env`:

```env
# Telegram Bot Token (временно можно оставить пустым для локальной разработки)
TELEGRAM_BOT_TOKEN=

# URL для локальной разработки
WEB_APP_URL=http://localhost:8000/index.html

# FastAPI Server Settings
SERVER_HOST=127.0.0.1
SERVER_PORT=8000

# Development Settings
DEBUG=true
```

### 3. Запуск локального сервера

```bash
# Запустите FastAPI сервер
python server.py

# Или с помощью uvicorn (рекомендуется)
uvicorn server:app --host 127.0.0.1 --port 8000 --reload
```

Сервер запустится на `http://127.0.0.1:8000`

### 4. Проверка работы

Откройте в браузере: `http://127.0.0.1:8000/index.html`

Должен открыться интерфейс плеера (без Telegram функций).

## Настройка Telegram бота

### 1. Создание бота

1. Напишите [@BotFather](https://t.me/BotFather) в Telegram
2. Отправьте команду `/newbot`
3. Следуйте инструкциям для создания бота
4. Получите токен вида: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz1234567890`

### 2. Настройка Mini App

1. В диалоге с @BotFather отправьте `/mybots`
2. Выберите вашего бота
3. Нажмите "Bot Features" → "Web App"
4. Добавьте новое Web App
5. Укажите URL: `http://localhost:8000/index.html`
6. Сохраните

### 3. Обновление .env файла

```env
# Telegram Bot Token (вставьте ваш токен)
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz1234567890

# URL вашего Mini App
WEB_APP_URL=http://localhost:8000/index.html

SERVER_HOST=127.0.0.1
SERVER_PORT=8000
DEBUG=true
```

### 4. Запуск Telegram бота

```bash
# В новом терминале (не закрывая FastAPI сервер)
python telegram_bot.py
```

## Тестирование в Telegram

### 1. Через Webogram (рекомендуется для разработки)

1. Откройте [Telegram Webogram](https://webogram.org/)
2. Авторизуйтесь с помощью своего Telegram аккаунта
3. Найдите вашего бота по имени
4. Напишите `/start`
5. Нажмите кнопку "🎵 Открыть SonicWave"

### 2. Через реальный Telegram (только с HTTPS)

Для работы в реальном Telegram нужен HTTPS. Для локальной разработки используйте ngrok:

```bash
# Установите ngrok
npm install -g ngrok
# или скачайте с https://ngrok.com/

# Запустите тоннель
ngrok http 8000

# Получите HTTPS URL вида: https://abc123.ngrok.io
```

Обновите `.env` файл:

```env
WEB_APP_URL=https://abc123.ngrok.io/index.html
```

Теперь можно тестировать через реальный Telegram.

## Решение проблем

### Проблема: "Unauthorized" ошибка

**Решение:** Включите DEBUG режим в `.env`:

```env
DEBUG=true
```

### Проблема: CORS ошибки

**Решение:** Убедитесь, что в `server.py` разрешены локальные домены:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8000", "https://webogram.org"],
    # ...
)
```

### Проблема: Бот не отвечает

**Решение:** Проверьте:
1. Запущен ли `telegram_bot.py`
2. Правильный ли токен в `.env`
3. Нет ли опечаток в токене

### Проблема: Mini App не открывается

**Решение:** 
1. Проверьте URL в настройках бота
2. Убедитесь, что сервер запущен
3. Попробуйте открыть URL напрямую в браузере

## Полезные команды

```bash
# Проверка запущенных процессов
ps aux | grep python

# Остановка всех Python процессов
pkill -f python

# Проверка портов
netstat -an | grep 8000

# Перезапуск сервера
uvicorn server:app --host 127.0.0.1 --port 8000 --reload --log-level debug
```

## Структура для разработки

```
NoirMusic/
├── server.py              # ← Редактируйте здесь backend
├── app.js                 # ← Редактируйте здесь frontend
├── style.css              # ← Редактируйте здесь стили
├── telegram_bot.py        # ← Редактируйте здесь бота
├── .env                   # ← Настройки окружения
└── index.html             # ← Главная страница
```

## Дебаг и логирование

Включите подробное логирование в `server.py`:

```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

Или запускайте с флагом:

```bash
uvicorn server:app --reload --log-level debug
```

Теперь вы можете разрабатывать и тестировать Telegram Mini App локально! 🚀