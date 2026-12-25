# FireClient (Fabric 1.21.11)

## Сборка
Нужна Java 21.
```
./gradlew build        (Windows: gradlew.bat build)
```
Готовый мод: `build/libs/fireclient-0.1.0.jar`. Для работы нужен Fabric API (лаунчер ставит его сам).

Тест в IDE без лаунчера: `./gradlew runClient`.

## В игре
- **Right Shift** — меню FireClient (ЛКМ по модулю — вкл/выкл, ПКМ или стрелка — настройки).
- **C** — зум (колесо мыши меняет приближение). Клавиши меняются в «Управление → FireClient».
- Кнопка «Редактор HUD» — перетаскивание элементов по экрану.
- Настройки: `.minecraft/config/fireclient.json`.

## Модули
HUD: FPS, Координаты, Пинг, CPS, Нажатия клавиш, Броня · Визуал: Зум, Fullbright, Плащ · Оптимизация: Буст FPS.

## Лаунчер
`launcher/fireclient-manager.js` — вызвать `syncFireClient(...)` перед запуском сборки.
