# Прогресс релизов

Сайт: https://rrllqq216-rgb.github.io/firelauncher/ (папка `docs/`, только HTML и CSS)

| Функция | Статус |
|---|---|
| Animation System | Реализована, предварительная сборка 0.2.0-beta.1. Ожидает проверки владельцем на Windows |
| Каталог модов (Modrinth) | Не начата |
| Автообновление | Не начато |

## 0.2.0-beta.1, Animation System (2026-12-25)

- EXE: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.2.0-beta.1/FireLauncher-Setup-0.2.0-beta.1.exe
- ZIP: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.2.0-beta.1/FireLauncher-0.2.0-beta.1-source.zip
- SHA-256 EXE: d6cc2c76123cd91f093c276eeed3ff11fedaacd0f0717d50f9acb90ab21d2c97

Проверено в Electron на Linux: переходы между страницами в High, Low и Off, нажатия во время анимаций, окна, уведомления, панель запуска, переключатели, скорость, сохранение после перезапуска.

Проверено на Windows в GitHub Actions (windows-latest): тихая установка и открытие окна лаунчера прошли. Ссылки на EXE и ZIP скачиваются, контрольная сумма EXE совпадает.

Не проверено владельцем: установка и открытие EXE на Windows. Запуск самого Minecraft на этом этапе не проверялся.

Известные проблемы: установщик без цифровой подписи, SmartScreen может показать предупреждение.

Следующая функция: каталог модов. Начинается после подтверждения владельца, что EXE устанавливается и открывается.
