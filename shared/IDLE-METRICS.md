# Метрики idle-прототипов (обязательны для R&D Idle Adventure)

Подключение: `<script src="../shared/analytics.js"></script>`, `StudioAnalytics.init('<game-id>')`.
`analytics.js` сам добавляет к каждому событию: `id` (уникальный, дубли отбрасываются), `session`, `source` (`?src=player|founder|qa_auto|preview`), `tester` (`?tester=T01`), `playtest` (`?pt=<id прогона>`). `session_end` содержит `durMs`.

| Что фиксируем | Событие | Поля |
|---|---|---|
| Первое самостоятельное действие | `first_action` | `kind`, `msFromStart` |
| Ручные действия | `action` | `kind` (dig, tap, move…), без спама: агрегировать по 10 или раз в 5 с (`count`) |
| Полученные ресурсы | `resource_gain` | `res`, `amount`, `via` (manual / auto / reward); агрегировать раз в 10 с |
| Покупка улучшения | `upgrade_buy` | `upgrade`, `level`, `cost`, `res` |
| Развитие персонажа/инструмента | `upgrade_buy` или `level_up` | `what`, `level` |
| Открытие территории / возможности | `unlock` | `what` (area/feature/item), `id`, `msFromStart` |
| Находки и коллекция | `collect` | `item`, `rarity` |
| Добровольное продолжение | `continue_prompt` | на 10-й минуте показать «Продолжить?» → `answer` yes/no |
| Завершение игры | `quit_survey` | кнопка «Закончить» → причина (`reason`: скучно / непонятно / устал / всё понял / другое), `interest` 1–5, `return` (да/может/нет) |
| Длительность сессии | `session_end` | `durMs` (автоматически) |

Правила: прогресс в localStorage с префиксом `<game-id>_`; кнопка сброса прогресса; `?src=preview` ничего не пишет. Результаты реальных участников не имитировать; QA помечается `?src=qa_auto`.
