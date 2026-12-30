# Справочники

Пример «Дороги» находится в [roads.ts](../roads.ts). Страница открывается по адресу `/catalogs/roads`.

## Новый справочник

1. Опишите объект через `vtk.object` и выведите тип через `vtk.infer<typeof schema>`. Для обоих полей укажите `.required()`. Ограничение длины задаётся через `vtk.string(30)` или `.maxLength(30)`. Нужны уникальный `id` типа `string | number` и строковый `name`. В примере код строковый, чтобы сохранить буквы и ведущие нули.
2. Создайте компонент на основе `BaseCatalogEditComponent<T>`. Вставьте поля внутрь `<vtk-catalog-edit [editor]="this">`. К текстовым полям подключайте `vtk-input` с `[formField]="form.name"`. Импортируйте `FormField` из `@angular/forms/signals`.
3. В `CatalogConfig<T>` укажите `title`, `apiEndpoint`, `schema`, фабрику новой записи `create` и `editComponent`. Форма использует `schema.apply(path)`, загрузка и сохранение используют `schema.parseChecked(value)`. Для дополнительных правил Angular Signal Forms передайте `onApplyValidators`, например `path => maxLength(path.name, 100)`.
4. Создайте один экземпляр `new Catalog(config)` в поле сервиса, создаваемого Angular. Передайте его в `<vtk-catalog-list [catalog]="catalogs.roads" />` и в `[items]` у `vtk-select`. Экземпляр разделяет данные между списком и полями выбора.

## Выбор

```html
<vtk-select label="Дорога" [formField]="form.road_id" [items]="catalogs.roads"
  selectMode="dialog" [multiply]="false" valueField="id" displayField="name" />
```

В режиме `dropdown` открывается CDK Overlay, в режиме `dialog` используется CDK Dialog. Для одиночного выбора начальное значение поля равно `null`, для множественного — пустому массиву. Поле `valueField` должно содержать уникальные строки или числа. При изменении ключа или удалении записи через тот же экземпляр справочника связанные поля обновляются.

## Свои компоненты

- В `listComponent` передайте компонент, наследующий `BaseCatalogListComponent<T>`. Он получает вход `catalog`. Используйте `catalog().rows()`, `edit()`, `edit(row)` и `remove(row)`.
- В `selectComponent` передайте компонент с полем `readonly selection = input.required<CatalogSelection<T>>()`. Контекст содержит `catalog`, `multiple`, `selected(row)` и `toggle(row)`. Подтверждение множественного выбора и отмена остаются в общей оболочке.

Если один из компонентов отсутствует, соответствующее представление использует виртуальную таблицу. Виртуализация ограничивает число строк в DOM. Загрузка и поиск работают со всем массивом.

## Источник данных

Свойство `localSeed` включает локальный режим. До первого изменения используются начальные записи, затем данные хранятся в localStorage по ключу `apiEndpoint`.

Для REST удалите `localSeed`. GET по `apiEndpoint` должен возвращать массив записей. Создание выполняется через POST, изменение через PUT, удаление через DELETE. Для PUT и DELETE к адресу добавляется исходный идентификатор записи в виде URL-сегмента. После успешной записи список загружается повторно.

## Вкладка «Справочники»

В массив `entries` в [routes.ts](./routes.ts) добавьте объект с уникальным `path`, названием `title` и ленивой загрузкой компонента списка через `loadComponent`. Например, для страницы `CitiesPage` из файла `src/app/cities.ts` добавьте следующую запись.

```ts
{ path: 'cities', title: 'Города', loadComponent: () => import('../cities').then(m => m.CitiesPage) }
```

Ссылка появится автоматически. Адрес страницы будет `/catalogs/cities`. При открытии `/catalogs` загружается первая запись массива.
