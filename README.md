# SonicWave Music Player - Telegram Mini App

🎵 Музыкальный плеер, полностью адаптированный под мобильные устройства и интегрированный в Telegram Mini Apps.

## Особенности

### 🚀 Telegram Mini App
- Работает прямо в Telegram без установки
- Полная интеграция с Telegram Web Apps SDK
- Безопасная аутентификация через Telegram
- Автоматическое определение пользователя

### 📱 Мобильная адаптация
- Полностью адаптивный дизайн для всех размеров экранов
- Оптимизация под touch-взаимодействие
- Удобная навигация для мобильных устройств
- Поддержка всех ориентаций экрана

### 🎵 Музыкальные функции
- Поиск музыки по названию и артисту
- Просмотр рекомендаций и трендов
- Добавление треков в избранное
- Перемешивание треков
- Режимы просмотра: сетка и список
- Синхронизированный плеер в модальных окнах

### 🔒 Безопасность
- Защита от CSRF атак
- Валидация данных от Telegram
- Безопасное хранение пользовательских данных
- HTTPS обязательные требования

## Технологии

### Backend
- **FastAPI** - Асинхронный веб-фреймворк
- **yt-dlp** - Загрузка музыки с SoundCloud
- **Python** - Язык программирования

### Frontend
- **Vanilla JavaScript** - Чистый JavaScript без фреймворков
- **CSS3** - Современные стили и анимации
- **Telegram Web Apps SDK** - Интеграция с Telegram

### Интеграция
- **Telegram Bot API** - Взаимодействие с ботом
- **CORS** - Кросс-доменные запросы
- **JWT** - Аутентификация (опционально)

## Установка и запуск

### 1. Установка зависимостей

```bash
# Установка Python зависимостей
pip install -r requirements.txt

# Или установка вручную
pip install fastapi uvicorn yt-dlp python-dotenv telebot
```

### 2. Настройка окружения

Создайте файл `.env` на основе `.env.example`:

```bash
cp .env.example .env
```

Заполните `.env` файл своими значениями:

```env
# Telegram Bot Token (обязательно)
TELEGRAM_BOT_TOKEN=ваш_токен_бота

# URL вашего Telegram Mini App (обязательно)
WEB_APP_URL=https://your-domain.com/index.html

# FastAPI Server Settings
SERVER_HOST=127.0.0.1
SERVER_PORT=8000

# Development Settings
DEBUG=true
```

### 3. Запуск сервера

```bash
# Запуск FastAPI сервера
python server.py

# Или с помощью uvicorn
uvicorn server:app --host 127.0.0.1 --port 8000 --reload
```

### 4. Запуск Telegram бота

```bash
python telegram_bot.py
```

### 5. Настройка Telegram Mini App

1. Получите токен у [@BotFather](https://t.me/BotFather)
2. Настройте Mini App в BotFather с вашим URL
3. Убедитесь, что ваш сайт работает по HTTPS
4. Добавьте бота в группу или начните с ним диалог

## Структура проекта

```
NoirMusic/
├── server.py              # FastAPI сервер
├── telegram_bot.py        # Telegram бот
├── app.js                 # Frontend логика
├── index.html             # Главная страница
├── style.css              # Стили
├── .env                   # Переменные окружения
├── .env.example           # Пример переменных окружения
└── README.md             # Документация
```

## API Эндпоинты

### GET /search
Поиск музыки по запросу

**Параметры:**
- `q` (string, required) - Поисковый запрос

**Пример:**
```
GET /search?q=Electro%20best
```

**Ответ:**
```json
{
  "tracks": [
    {
      "title": "Track Name",
      "artist": "Artist Name",
      "sc_url": "https://soundcloud.com/...",
      "cover": "https://i1.sndcdn.com/..."
    }
  ]
}
```

### GET /get_url
Получение прямой ссылки на аудио

**Параметры:**
- `url` (string, required) - URL трека SoundCloud

**Пример:**
```
GET /get_url?url=https://soundcloud.com/...
```

**Ответ:**
```json
{
  "real_url": "https://cf-media.sndcdn.com/..."
}
```

## Безопасность

### Telegram initData
Все запросы к серверу проходят валидацию initData от Telegram:

1. Проверка подлинности данных
2. Защита от CSRF атак
3. Аутентификация пользователя

### CORS
Настроены безопасные CORS политики для Telegram доменов.

### HTTPS
Требуется HTTPS для работы в Telegram Mini Apps.

## Разработка

### Hot Reload
Для разработки используйте режим hot reload:

```bash
uvicorn server:app --reload
```

### Отладка
Включите DEBUG режим в `.env` файле:

```env
DEBUG=true
```

### Тестирование
Тестирование можно проводить через Telegram Webogram или локально с отключенной валидацией.

## Деплой

### Heroku
1. Создайте приложение на Heroku
2. Загрузите код
3. Настройте переменные окружения
4. Укажите правильный URL в BotFather

### VPS
1. Установите Python и зависимости
2. Настройте Nginx и Gunicorn
3. Получите SSL сертификат (Let's Encrypt)
4. Настройте systemd сервис

### Docker
```bash
docker build -t sonicswave .
docker run -p 8000:8000 sonicswave
```

## Поддержка

### Требования
- Python 3.8+
- Telegram аккаунт
- HTTPS сертификат
- SoundCloud доступ

### Ограничения
- Зависимость от SoundCloud
- Ограничения Telegram на размер файлов
- Необходимость HTTPS для Mini Apps

### Помощь
- [Telegram Bot API Documentation](https://core.telegram.org/bots/api)
- [Telegram Web Apps Documentation](https://core.telegram.org/bots/webapps)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)

## Лицензия

MIT License - см. LICENSE файл для подробностей.

## Автор

SonicWave Team