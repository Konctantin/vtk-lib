# Поля Angular Signal Forms

Импортируйте компоненты из `./controls` и `FormField` из `@angular/forms/signals`. Пример формы с типами и валидаторами есть в [controls.spec.ts](./controls.spec.ts).

```html
<vtk-input label="Название" [formField]="fields.name" />
<vtk-select label="Тип" [items]="options" [formField]="fields.type" />
<vtk-numeric label="Сумма" [decimals]="2" [minValue]="0" [maxValue]="100"
  [formField]="fields.amount" />
<vtk-date label="Дата" displayMask="dd.MM.yyyy" storageMask="yyyy-MM-ddTHH:mm:ss"
  [useTimezone]="false" [formField]="fields.date" />
<vtk-checkbox label="Подтверждаю" [formField]="fields.confirmed" />
```

Все компоненты наследуют `BaseControl<T>` и поддерживают `[(value)]`. В форме задавайте валидаторы через схему Signal Forms. После изменения или потери фокуса под полем выводится первая ошибка. Ошибки разбора числа и даты появляются сразу и делают поле формы невалидным. Последнее корректное значение модели сохраняется до исправления ввода.

| Компонент | Значение | Настройки |
| --- | --- | --- |
| vtk-input | string | Текстовое поле |
| vtk-select | string, number, null или массив ключей | `items` принимает справочник или массив с полями id и name. `valueField` и `displayField` по умолчанию равны id и name. `selectMode` принимает dropdown или dialog. Для нескольких значений задайте `[multiply]="true"` и начальное значение [] |
| vtk-numeric | number или null | `decimals` по умолчанию 2. Разделитель при вводе — точка или запятая. Границы `minValue` и `maxValue` включительные |
| vtk-date | string или null | По умолчанию отображается dd.MM.yyyy, сохраняется yyyy-MM-ddTHH:mm:ss |
| vtk-checkbox | boolean | Нажатие на подпись переключает значение |

Маски даты поддерживают yyyy, MM, dd, HH, mm и ss. Указывайте год, месяц и день в обеих масках. Разделители подставляются при наборе цифр. Если время скрыто, при смене дня сохраняется время исходной записи. Для новой даты используется полночь.

По умолчанию время хранится без смещения. При `[useTimezone]="true"` компонент принимает строку с суффиксом Z или смещением вида +03:00, отображает время устройства и сохраняет UTC с суффиксом Z. Для этого режима включите часы, минуты и секунды в маску хранения. Суффикс добавляется автоматически.

В календаре стрелки меняют день или неделю, Page Up и Page Down переключают месяц, Enter выбирает день, Escape закрывает диалог.

## Оформление

Все пять полей принимают `size` (`sm` по умолчанию, `md` или `lg`), `labelClass` для подписи, `icon` для класса Bootstrap Icons и `iconClass` для дополнительных классов иконки. Без `icon` место слева не резервируется.

```html
<vtk-input label="Название" size="md" labelClass="fw-semibold"
  icon="bi-pencil" iconClass="text-primary" [formField]="fields.name" />
```
