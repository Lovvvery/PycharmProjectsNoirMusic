import telebot
from telebot import types
import os
from dotenv import load_dotenv

# Загрузка переменных окружения
load_dotenv()

# Получение токена из переменных окружения
BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')

if not BOT_TOKEN:
    raise ValueError("TELEGRAM_BOT_TOKEN не найден в переменных окружения. Создайте файл .env и добавьте: TELEGRAM_BOT_TOKEN=ваш_токен")

# Инициализация бота
bot = telebot.TeleBot(BOT_TOKEN)

@bot.message_handler(commands=['start'])
def send_welcome(message):
    """Обработчик команды /start"""
    # Создаем клавиатуру с кнопкой для запуска Mini App
    keyboard = types.InlineKeyboardMarkup()
    app_button = types.InlineKeyboardButton(
        text="🎵 Открыть SonicWave",
        web_app=types.WebAppInfo(url="https://your-domain.com/index.html")
    )
    keyboard.add(app_button)
    
    welcome_text = """
🤖 Добро пожаловать в SonicWave Bot!

🎵 Слушайте музыку прямо в Telegram
🔍 Ищите любимые треки и артистов
❤️ Добавляйте в избранное
📱 Полностью адаптировано под мобильные устройства

Нажмите кнопку ниже, чтобы открыть музыкальный плеер:
"""
    
    bot.send_message(
        message.chat.id,
        welcome_text,
        reply_markup=keyboard,
        parse_mode='Markdown'
    )

@bot.message_handler(commands=['help'])
def send_help(message):
    """Обработчик команды /help"""
    help_text = """
📖 *Доступные команды:*

/start - Запустить бота и открыть плеер
/help - Показать это сообщение
/info - Информация о боте

🎵 *Функции плеера:*
• Поиск музыки по названию и артисту
• Просмотр рекомендаций
• Добавление треков в избранное
• Перемешивание треков
• Просмотр в виде сетки или списка

📱 *Особенности Telegram Mini App:*
• Работает прямо в Telegram
• Не требует установки
• Сохраняет ваши настройки
• Полностью адаптирован под мобильные устройства
"""
    
    bot.send_message(message.chat.id, help_text, parse_mode='Markdown')

@bot.message_handler(commands=['info'])
def send_info(message):
    """Обработчик команды /info"""
    info_text = """
🎧 *SonicWave Music Player*

🚀 *Telegram Mini App*
📱 Полностью адаптирован под мобильные устройства
⚡ Быстрый и удобный интерфейс
🎵 Поддержка SoundCloud

🛠 *Технологии:*
• Backend: FastAPI (Python)
• Frontend: Vanilla JavaScript
• Telegram Bot API
• yt-dlp для загрузки музыки

🔒 *Безопасность:*
• Безопасная авторизация через Telegram
• Защита от CSRF атак
• Валидация данных

💡 *Советы:*
• Используйте поиск для быстрого доступа к трекам
• Добавляйте любимые треки в избранное
• Переключайтесь между режимами просмотра
• Включайте перемешивание для разнообразия
"""
    
    bot.send_message(message.chat.id, info_text, parse_mode='Markdown')

@bot.message_handler(func=lambda message: True)
def echo_all(message):
    """Обработчик всех остальных сообщений"""
    response_text = """
Я не понимаю этот текст. 

Пожалуйста, используйте команды:
• /start - Запустить плеер
• /help - Помощь
• /info - Информация о боте

Или нажмите кнопку "🎵 Открыть SonicWave" для запуска музыкального плеера.
"""
    
    # Создаем клавиатуру с кнопкой для запуска Mini App
    keyboard = types.InlineKeyboardMarkup()
    app_button = types.InlineKeyboardButton(
        text="🎵 Открыть SonicWave",
        web_app=types.WebAppInfo(url="https://your-domain.com/index.html")
    )
    keyboard.add(app_button)
    
    bot.send_message(
        message.chat.id,
        response_text,
        reply_markup=keyboard,
        parse_mode='Markdown'
    )

if __name__ == '__main__':
    print("🚀 Запуск Telegram бота...")
    print("🤖 Бот готов к работе!")
    print("📱 Отправьте /start в Telegram, чтобы начать")
    
    try:
        bot.polling(none_stop=True)
    except Exception as e:
        print(f"❌ Ошибка при работе бота: {e}")