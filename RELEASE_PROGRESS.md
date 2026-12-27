# Прогресс релизов

Сайт: https://rrllqq216-rgb.github.io/firelauncher/ (папка `docs/`, только HTML и CSS)

| Функция | Статус |
|---|---|
| Animation System | Готова: 0.2.0-beta.1, владелец подтвердил, что работает |
| Каталог модов (Modrinth) | Реализован, предварительная сборка 0.3.0-beta.1. Ожидает проверки владельцем |
| Автообновление | Готово в стабильной версии 0.4.0 |

## 0.6.1, переделана анимация «Боком», стабильная (2026-12-27)

- EXE: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.6.1/FireLauncher-Setup-0.6.1.exe
- ZIP: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.6.1/FireLauncher-0.6.1-source.zip

Проверено в настоящей игре на GitHub: боковое положение в покое, удар в сторону, ползунки, скорость, остальные режимы. На Windows: установка и обновление. Ждём оценку владельца, затем функция №1.

## 0.6.0, FireClient: анимации удара (№14), стабильная (2026-12-27)

- EXE: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.6.0/FireLauncher-Setup-0.6.0.exe
- ZIP: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.6.0/FireLauncher-0.6.0-source.zip

Проверено в настоящей игре на GitHub (Linux): меню, выбор кнопками, сохранение, снимки ударов «Боком», «Прямо», «360», выключенный модуль. На Windows: установка и обновление лаунчера.

Не проверено: ощущения в бою на компьютере владельца. Следующая функция №1 (таймеры эффектов) после слова «продолжай».

## 0.5.1, исправление FPS 30, стабильная (2026-12-27)

- EXE: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.5.1/FireLauncher-Setup-0.5.1.exe
- ZIP: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.5.1/FireLauncher-0.5.1-source.zip
- SHA-256 EXE: df04c0188c742716ffe5ab506dd43951adbe4afe5287aa9b8f1e94cf10bfee5c

Проверено на Windows в GitHub Actions: установка, обновление с 0.3.9, перед запуском выключается VSync, лимит 30 поднимается до 120, для java.exe записывается производительная видеокарта.

Не проверено: FPS в самой игре (на сервере нет видеокарты). Тихая установка на сервере иногда падает (код -1073741819), повторный запуск проходит.

## 0.5.0, «Мои моды», стабильная (2026-12-27)

- EXE: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.5.0/FireLauncher-Setup-0.5.0.exe
- ZIP: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.5.0/FireLauncher-0.5.0-source.zip
- SHA-256 EXE: ba19b7b7e92922b3d17f7487d7a8f80f63fb43113ac7346416b8fc38fac9a00a

Проверено на Windows в GitHub Actions: установка и открытие, обновление с 0.3.9 до 0.5.0, выключение мода и удаление в корзину. Ссылки скачиваются.

Не проверено: запуск Minecraft с модами.

## 0.4.0, автообновление, стабильная (2026-12-25)

- EXE: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.4.0/FireLauncher-Setup-0.4.0.exe
- ZIP: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.4.0/FireLauncher-0.4.0-source.zip
- SHA-256 EXE: fd040599c8d0f275a98a03cdd25a38cb2ca980034dcce12745bbbc17fa902efe

Проверено на Windows в GitHub Actions: сборка 0.3.9 предложила 0.4.0, «Позже» ничего не скачало, без согласия обновление не установилось даже после закрытия, после «Обновить» и «Перезапустить» установилась 0.4.0 и лаунчер открылся. Ссылки скачиваются.

Не проверено: запуск Minecraft с модами из каталога.

## 0.3.0-beta.1, каталог модов (2026-12-25)

- EXE: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.3.0-beta.1/FireLauncher-Setup-0.3.0-beta.1.exe
- ZIP: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.3.0-beta.1/FireLauncher-0.3.0-beta.1-source.zip
- SHA-256 EXE: 98b62b53fa9a08ee978ed31a9f1a1d6707f410377856bd623c3611c5729d0974

Проверено в Electron на Linux с настоящим Modrinth: поиск, установка с зависимостями, Release и Beta, предупреждение о Beta, Safe Mode (оба уровня и отключение), сборка Vanilla. На подменных ответах: запрет Alpha, несовместимые моды, повреждённый файл, сохранение Fabric API при отключении FireClient.

Проверено на Windows в GitHub Actions: установка и открытие окна прошли. Ссылки скачиваются, контрольная сумма EXE совпадает.

Не проверено: запуск Minecraft с установленными модами.

## 0.2.0-beta.1, Animation System (2026-12-25)

- EXE: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.2.0-beta.1/FireLauncher-Setup-0.2.0-beta.1.exe
- ZIP: https://github.com/rrllqq216-rgb/firelauncher/releases/download/v0.2.0-beta.1/FireLauncher-0.2.0-beta.1-source.zip
- SHA-256 EXE: d6cc2c76123cd91f093c276eeed3ff11fedaacd0f0717d50f9acb90ab21d2c97

Проверено в Electron на Linux: переходы между страницами в High, Low и Off, нажатия во время анимаций, окна, уведомления, панель запуска, переключатели, скорость, сохранение после перезапуска.

Проверено на Windows в GitHub Actions (windows-latest): тихая установка и открытие окна лаунчера прошли. Ссылки на EXE и ZIP скачиваются, контрольная сумма EXE совпадает.

Владелец подтвердил, что сборка работает.

Известные проблемы: установщик без цифровой подписи, SmartScreen может показать предупреждение.
