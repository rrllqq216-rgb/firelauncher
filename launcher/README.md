# FireLauncher

Лаунчер Minecraft на Electron: вход через Microsoft или в автономном режиме, запуск любой релизной версии Vanilla или Fabric, встроенная консоль, настройки памяти и параметров запуска, переключатель мода FireClient (только для 1.21.11 Fabric).

## Запуск в режиме разработки

Требуется Node.js 20+.

```bash
npm install
npm start
```

## Сборка установщика (Windows/macOS/Linux)

```bash
npm run dist
```

Готовый установщик появится в папке `dist/`. Только для Windows: `npm run dist:win`.

Установщик без цифровой подписи, поэтому SmartScreen при первом запуске может показать предупреждение.

## Вход через Microsoft

Эта функция требует собственное приложение в Azure (это бесплатно, Client ID не является секретом):

1. Откройте portal.azure.com → **Microsoft Entra ID → App registrations → New registration**.
2. Supported account types: **Personal Microsoft accounts only**.
3. Redirect URI оставьте пустым.
4. В **Authentication → Advanced settings** включите **Allow public client flows**.
5. Скопируйте **Application (client) ID** и вставьте в Настройки лаунчера → «Вход через Microsoft».
6. Новые приложения проходят ручную проверку Mojang для доступа к Minecraft API: https://aka.ms/mce-reviewappid — до одобрения вход будет завершаться ошибкой на последнем шаге (это ограничение Microsoft/Mojang, не баг лаунчера).

До получения своего Client ID полностью рабочим остаётся **автономный режим** (оффлайн), в том числе для серверов с `online-mode=false`.

## Структура

- `main.js` / `preload.js`: процесс Electron и IPC-мост
- `src/instances.js`: сборки. Основная лежит в корне папки игры, остальные в `instances/<id>` со своими мирами и модами
- `src/launcher-core.js`: проверка Java, профиль Fabric, запуск игры
- `src/versions.js`: версии Mojang и Fabric
- `src/fireclient-manager.js`: установка и удаление FireClient и Fabric API
- `src/auth.js`, `src/java.js`, `src/store.js`: вход, Java и память, настройки
- `renderer/motion.css`, `renderer/motion.js`: анимации (режимы High, Low, Off и скорость от 0,5× до 2×)
- `renderer/`: интерфейс, по файлу на вкладку (`play`, `builds`, `versions`, `fireclient`, `console`, `settings`), общие функции в `ui.js`
- `resources/fireclient-0.3.0.jar`: мод FireClient
- `src/modrinth.js`, `renderer/mods.js`, `renderer/mymods.js`: каталог и список модов

- `src/packs.js`, `src/backgrounds.js`: файлы сборок `.firepack` и фоны

## Моды

Вкладка «Моды» ищет на Modrinth моды под версию выбранной Fabric-сборки и кладёт их в её папку `mods` вместе с обязательными зависимостями. Ставятся только Release и Beta.

Safe Mode (включён по умолчанию):

- мягкий уровень показывает проекты от 1 000 загрузок, строгий от 100 000;
- скрываются и не устанавливаются проекты, статус которых на Modrinth известен и не равен `approved` или `archived`;
- если статус получить не удалось, проект не скрывается.

Популярность не доказывает безопасность. Антивирусной проверки файлов нет.

Переключатель «Мои моды» показывает моды выбранной сборки. Выключение переименовывает файл в `.jar.disabled`, удаление переносит его в корзину. Мод FireClient и добавленный для него Fabric API управляются лаунчером.

## Обновления

Установленный лаунчер проверяет при запуске последнюю стабильную версию в GitHub Releases. Предварительные сборки не предлагаются. Скачивание начинается после «Обновить», установка после «Перезапустить».

Выпуск версии: поднять `version` в `package.json`, собрать, создать черновик релиза, загрузить EXE, `.exe.blockmap` и `latest.yml`, затем опубликовать.

## FPS

Перед запуском `src/performance.js` выключает VSync и замедление без действий в `options.txt`, поднимает лимит ниже 60 до 120 и в Windows назначает `java.exe` производительную видеокарту (`HKCU\Software\Microsoft\DirectX\UserGpuPreferences`). Отключается в «Настройки → Запуск».

## Java

Нужная Java (Eclipse Temurin 8, 17, 21 или 25) скачивается при первом запуске версии в папку `java` внутри папки игры. Если на компьютере уже есть 64-битная Java той же версии, используется она.

## Файл сборки .firepack

Это ZIP с `firepack.json` (версия игры, загрузчик, ссылки на Modrinth и контрольные суммы), папкой `files/` с настройками и модами, которых нет на Modrinth, и фоном. Миры не входят. Импорт: кнопка на вкладке «Сборки», перетаскивание в окно или двойной клик по файлу, если лаунчер установлен через установщик.
