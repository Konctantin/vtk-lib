import {
  applyEach,
  createMetadataKey,
  disabled,
  LogicFn,
  max,
  MAX_LENGTH,
  maxDate,
  metadata,
  min,
  MIN_LENGTH,
  minDate,
  PathKind,
  pattern,
  REQUIRED,
  SchemaPath,
  SchemaPathRules,
  validate,
} from '@angular/forms/signals';

/**
 * Публичное API библиотеки валидации.
 */
/* eslint-disable @typescript-eslint/no-namespace */
export namespace vtk {
  export type infer<T> = Infer<T>;

  export interface RowSchema<T> extends Schema<T> {
    readonly shape: { [K in keyof T]: { readonly _type: T[K] } };
  }

  export interface Schema<T> {
    parse(input: unknown): T;
    parseChecked(input: unknown): T;
    apply: BaseSchema<T>['apply'];
  }
}

/** Вспомогательный тип для извлечения типа данных из схемы */
type Infer<T> = T extends { _type: infer U } ? U : never;

/** Упрощает отображение сложных типов в IDE (делает их плоскими) */
type Simplify<T> = T extends object ? { [K in keyof T]: T[K] } & {} : T;

type BaseValidator = {
  kind: 'required' | 'disabled';
};

type NumberValidator = {
  kind: 'min' | 'max' | 'minLength' | 'maxLength';
  value: number;
};

type DateValidator = {
  kind: 'minDate' | 'maxDate';
  value: Date;
};

type PatternValidator = {
  kind: 'pattern';
  value: RegExp;
};

type VagonValidator = {
  kind: 'vagon';
};

/** Описание структуры валидатора, хранящегося внутри схемы */
type Validator = (
  BaseValidator | NumberValidator | DateValidator | PatternValidator | VagonValidator
) & {
  message?: string;
};

/**
 * Базовый абстрактный класс для всех типов схем.
 * Содержит общую логику накопления валидаторов и установки значений по умолчанию.
 */
abstract class BaseSchema<T> {
  /** Фантомное поле для работы vtk.infer. */
  readonly _type!: T;
  /** Значение, используемое parse(), если входные данные отсутствуют */
  protected defaultValue: T | null = null;
  /** Список зарегистрированных правил валидации для текущего узла */
  readonly validators: Validator[] = [];
  /** Преобразует входные данные в целевой тип согласно правилам схемы */
  abstract parse(input: any): T | null;
  /** Устанавливает значение по умолчанию для схемы */
  default(val: T | null): this {
    this.defaultValue = val;
    return this;
  }
  /** Добавляет проверку на обязательное наличие значения (non-empty) */
  required(message?: string): this & { readonly _type: NonNullable<T> } {
    this.validators.unshift({ kind: 'required', message });
    return this as this & { readonly _type: NonNullable<T> };
  }

  /** Отключает взаимодействие */
  disabled(): this {
    this.validators.unshift({ kind: 'disabled' });
    return this;
  }

  /**
   * Связывает текущую схему с путем в Angular Signals Forms.
   * Автоматически вешает все накопленные валидаторы на сигнал.
   */
  apply<TValue, TPathKind extends PathKind = PathKind.Root>(
    path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
  ): void {
    applyValidators(path, this);
  }
}

/** Схема для строковых данных */
class StringSchema extends BaseSchema<string | null> {
  private trimWhitespace = false;

  trim(): this {
    this.trimWhitespace = true;
    return this;
  }

  /**
   *
   * @param maximumLength
   */
  constructor(public maximumLength: number) {
    super();
    if (maximumLength > -1) {
      this.validators.push({
        kind: 'maxLength',
        value: maximumLength,
        message: `Длина не может быть больше ${maximumLength}`,
      });
    }
  }
  /** Ограничение на минимальное количество символов */
  public minLength(value: number, message?: string): this {
    this.validators.push({ kind: 'minLength', value, message });
    return this;
  }
  /** Ограничение на максимальное количество символов */
  public maxLength(value: number, message?: string): this {
    this.validators.push({ kind: 'maxLength', value, message });
    return this;
  }
  /** Проверка строки на соответствие регулярному выражению */
  public pattern(value: RegExp, message?: string): this {
    this.validators.push({ kind: 'pattern', value, message });
    return this;
  }
  parse(input: unknown): string | null {
    const val = input ?? this.defaultValue;
    if (val !== null && typeof val !== 'string') throw new TypeError('Ожидалась строка');
    return this.trimWhitespace && val !== null ? val.trim() : val;
  }
}

/** Схема для числовых данных */
class NumberSchema extends BaseSchema<number | null> {
  /** Минимально допустимое числовое значение */
  public min(value: number, message?: string): this {
    this.validators.push({ kind: 'min', value, message });
    return this;
  }
  /** Максимально допустимое числовое значение */
  public max(value: number, message?: string): this {
    this.validators.push({ kind: 'max', value, message });
    return this;
  }
  /** Ограничение на минимальное количество символов */
  public minLength(value: number, message?: string): this {
    this.validators.push({ kind: 'minLength', value, message });
    return this;
  }
  /** Ограничение на максимальное количество символов */
  public maxLength(value: number, message?: string): this {
    this.validators.push({ kind: 'maxLength', value, message });
    return this;
  }
  parse(input: any): number | null {
    const val = input ?? this.defaultValue;
    return val;
  }
}

/** Схема для работы с датами (представленными в виде строк ISO) */
class DateSchema extends BaseSchema<string> {
  parse(input: any): string | null {
    const val = input ?? this.defaultValue;
    return val;
  }
}

/** Схема для работы с булевыми значениями */
class BooleanSchema extends BaseSchema<boolean> {
  parse(input: any): boolean | null {
    const val = input ?? this.defaultValue;
    return val;
  }
}

/** Схема для работы с номерами вагонов */
class VagonSchema extends BaseSchema<string> {
  constructor() {
    super();
    this.validators.push({
      kind: 'vagon',
      message: 'Не корректный номер вагона',
    });
  }
  parse(input: any): string | null {
    const val = input ?? this.defaultValue;
    return val;
  }
}

/** Схема для объектов. Позволяет описывать структуру ключей и их типы. */
class ObjectSchema<T extends Record<string, BaseSchema<any>>> extends BaseSchema<
  Simplify<{ [K in keyof T]: T[K]['_type'] }>
> {
  /** @param shape Объект, где ключи — имена полей, а значения — вложенные схемы */
  constructor(public shape: T) {
    super();
  }

  /** Проверка внешних данных без изменения поведения parse() при создании формы. */
  parseChecked(input: unknown): Simplify<{ [K in keyof T]: T[K]['_type'] }> {
    return checkedValue(this, input) as Simplify<{ [K in keyof T]: T[K]['_type'] }>;
  }

  /** Рекурсивно прогоняет parse() для каждого ключа объекта */
  parse(input: any): Simplify<{ [K in keyof T]: T[K]['_type'] }> {
    const result: any = {};
    const data = input || {};
    for (const key in this.shape) {
      result[key] = this.shape[key].parse(data[key]);
    }
    return result;
  }
}

/** Схема для массивов данных */
class ArraySchema<S extends BaseSchema<any>> extends BaseSchema<S['_type'][]> {
  /** @param itemSchema Схема, которой должен соответствовать каждый элемент массива */
  constructor(public itemSchema: S) {
    super();
  }

  /** Ограничение на минимальное количество элементов в массиве */
  public minLength(value: number, message?: string): this {
    this.validators.push({ kind: 'minLength', value, message });
    return this;
  }

  /** Ограничение на максимальное количество элементов в массиве */
  public maxLength(value: number, message?: string): this {
    this.validators.push({ kind: 'maxLength', value, message });
    return this;
  }

  parse(input: any): S['_type'][] {
    const list = input ?? this.defaultValue;
    if (!list || !Array.isArray(list)) return [];
    return list.map((item) => this.itemSchema.parse(item));
  }
}

/**
 * Фабрика для быстрого создания экземпляров схем.
 */
export const vtk = {
  fieldType(field: unknown) {
    if (field instanceof NumberSchema) return 'number';
    if (field instanceof BooleanSchema) return 'boolean';
    if (field instanceof DateSchema) return 'date';
    if (field instanceof ArraySchema) return 'array';
    if (field instanceof ObjectSchema) return 'object';
    return 'string';
  },
  /** Создать строковую схему, так же можно указать максимальную длину строки */
  string: (maxLength = -1) => new StringSchema(maxLength),
  /** Создать числовую схему */
  number: () => new NumberSchema(),
  /** Создать схему даты */
  date: () => new DateSchema(),
  /** Создать схему булевого типа */
  bool: () => new BooleanSchema(),
  /** Создать схему номера вагона */
  vagon: () => new VagonSchema(),
  /** Создать схему объекта на основе структуры shape */
  object: <T extends Record<string, BaseSchema<any>>>(shape: T) => new ObjectSchema(shape),
  /** Создать схему массива элементов */
  array: <T extends BaseSchema<any>>(itemSchema: T) => new ArraySchema<T>(itemSchema),
};

/////////////////////////////////////////////////////////////////////////////////////////

/**
 * Oпции, доступные в стандартных валидаторах.
 */
type BaseValidatorConfig<TValue, TPathKind extends PathKind> = {
  /**
   * Сообщение об ошибке, которое будет отображаться пользователю и включаться в текст сообщения об ошибке.
   */
  message?: string;
  /**
   * Пользовательские ошибки валидации для отображения вместо ошибок по умолчанию,
   * или функция, которая принимает `FieldContext` и возвращает пользовательские ошибки валидации.
   */
  error?: never;
  /**
   * Функция, которая принимает `FieldContext` и возвращает `true`, если необходимо применить валидатор.
   */
  when?: NoInfer<LogicFn<TValue, boolean, TPathKind>>;
};

/**
 * Получает длину или размер заданного значения.
 */
function getLengthOrSize(value: any): number {
  const v = value as { length: number; size: number };
  return typeof v.length === 'number' ? v.length : v.size;
}

/**
 *
 * @param value
 * @returns
 */
export function isEmpty(value: unknown): boolean {
  if (Array.isArray(value)) {
    return getLengthOrSize(value) === 0;
  }
  if (typeof value === 'number') {
    return isNaN(value);
  }
  return (typeof value === 'string' && !value.trim()) || value === false || value == null;
}

/**
 * Регистрирует валидатор обязательности заполнения. Применимо к строкам и массивам.
 *
 * Устанавливает метаданные REQUIRED.
 *
 * @param path Путь к сигналу формы.
 * @param config
 */
export function vtkRequired<TValue, TPathKind extends PathKind = PathKind.Root>(
  path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
  config?: BaseValidatorConfig<TValue, TPathKind> & {
    when?: NoInfer<LogicFn<TValue, boolean, TPathKind>>;
  },
): void {
  const REQUIRED_MEMO = metadata(path, createMetadataKey<boolean>(), (ctx) =>
    config?.when ? config.when(ctx) : true,
  );
  metadata(path, REQUIRED, ({ state }) => state.metadata(REQUIRED_MEMO)!()!);
  validate(path, (ctx) => {
    if (ctx.state.metadata(REQUIRED_MEMO)!() && isEmpty(ctx.value())) {
      if (config?.error) {
        return {
          kind: 'required',
          error: config.error,
        };
      }
      return {
        kind: 'required',
        message: config?.message ?? `Обязательно к заполнению`,
      };
    }
    return undefined;
  });
}

/**
 * Регистрирует валидатор минимальной длины. Применимо к строкам и массивам.
 *
 * Устанавливает метаданные MIN_LENGTH.
 *
 * @param path Путь к сигналу формы.
 * @param value Минимальное количество элементов/символов.
 * @param message Кастомное сообщение об ошибке.
 */
export function vtkMinLength<TValue, TPathKind extends PathKind = PathKind.Root>(
  path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
  value: number,
  config?: BaseValidatorConfig<TValue, TPathKind>,
): void {
  const MIN_LENGTH_MEMO = metadata(path, createMetadataKey<number | undefined>(), (ctx) => {
    if (config?.when && !config.when(ctx)) {
      return undefined;
    }
    return typeof value === 'number' ? value : undefined;
  });

  metadata(path, MIN_LENGTH, ({ state }) => state.metadata(MIN_LENGTH_MEMO)!());
  validate(path, (ctx) => {
    const val = ctx.value() ?? '';
    if (!ctx.value()) {
      return undefined;
    }
    const pattern = ctx.state.metadata(MIN_LENGTH)!();
    if (pattern === undefined) {
      return undefined;
    }
    if (getLengthOrSize(val) < value) {
      if (config?.error) {
        return {
          kind: 'minLength',
          error: config.error,
        };
      }
      return {
        kind: 'minLength',
        message: config?.message ?? `Длинна не может быть меньше ${value}`,
      };
    }
    return null;
  });
}

/**
 * Регистрирует валидатор максимальной длины. Применимо к строкам и массивам.
 *
 * Устанавливает метаданные MAX_LENGTH.
 *
 * @param path Путь к сигналу формы.
 * @param value Максимальное количество элементов/символов.
 * @param message Кастомное сообщение об ошибке.
 */
export function vtkMaxLength<TValue, TPathKind extends PathKind = PathKind.Root>(
  path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
  value: number,
  config?: BaseValidatorConfig<TValue, TPathKind>,
): void {
  const MAX_LENGTH_MEMO = metadata(path, createMetadataKey<number | undefined>(), (ctx) => {
    if (config?.when && !config.when(ctx)) {
      return undefined;
    }
    return typeof value === 'number' ? value : undefined;
  });

  metadata(path, MAX_LENGTH, ({ state }) => state.metadata(MAX_LENGTH_MEMO)!());

  validate(path, (ctx) => {
    const val = ctx.value() ?? '';
    if (!ctx.value()) {
      return undefined;
    }
    const pattern = ctx.state.metadata(MAX_LENGTH)!();
    if (pattern === undefined) {
      return undefined;
    }
    if (getLengthOrSize(val) > value) {
      if (config?.error) {
        return {
          kind: 'maxLength',
          error: config.error,
        };
      }
      return {
        kind: 'maxLength',
        message: config?.message ?? `Длинна не может быть больше ${value}`,
      };
    }
    return null;
  });
}

/**
 * Главная функция-оркестратор. Рекурсивно обходит схему (vtk) и применяет
 * соответствующие валидаторы к пути формы в Angular Signals Forms.
 *
 * Обрабатывает:
 * 1. Линейные правила (min, max, required и т.д.)
 * 2. Вложенные объекты (ObjectSchema) через обход ключей.
 * 3. Коллекции (ArraySchema) через `applyEach`.
 *
 * @param path Текущий узел пути в структуре формы.
 * @param schema Объект схемы, содержащий правила валидации.
 */
export function applyValidators<TValue, TPathKind extends PathKind, TSchema = any>(
  path: SchemaPath<TValue | any, SchemaPathRules.Supported, TPathKind>,
  schema: BaseSchema<TSchema>,
): void {
  for (const validator of schema.validators) {
    switch (validator.kind) {
      case 'required':
        vtkRequired(path, { message: validator.message });
        break;
      case 'disabled':
        disabled(path);
        break;
      case 'min':
        min(path, validator.value, { message: validator.message });
        break;
      case 'max':
        max(path, validator.value, { message: validator.message });
        break;
      case 'minDate':
        minDate(path, validator.value, { message: validator.message });
        break;
      case 'maxDate':
        maxDate(path, validator.value, { message: validator.message });
        break;
      case 'pattern':
        pattern(path, validator.value, { message: validator.message });
        break;
      // свои валидаторы, так как стандартные не поддерживают null
      case 'minLength':
        vtkMinLength(path, validator.value, { message: validator.message });
        break;
      case 'maxLength':
        vtkMaxLength(path, validator.value, { message: validator.message });
        break;
    }
  }

  if (schema instanceof ObjectSchema) {
    const shape = schema.shape;
    for (const key in shape) {
      const subPath = (path as any)[key];
      applyValidators(subPath, shape[key]);
    }
  }

  if (schema instanceof ArraySchema) {
    applyEach(path, (itemPath) => {
      applyValidators(itemPath as any, schema.itemSchema);
    });
  }
}

function checkedValue(schema: BaseSchema<unknown>, input: unknown): unknown {
  if (schema instanceof ObjectSchema) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new TypeError('Ожидался объект');
    }
    return Object.fromEntries(
      Object.keys(schema.shape).map((key) => [
        key,
        checkedValue(schema.shape[key], (input as Record<string, unknown>)[key]),
      ]),
    );
  }

  let value: unknown;
  if (schema instanceof ArraySchema && input != null) {
    if (!Array.isArray(input)) throw new TypeError('Ожидался массив');
    value = input.map((item) => checkedValue(schema.itemSchema, item));
  } else {
    value = schema.parse(input);
  }
  if (value != null) {
    if (schema instanceof NumberSchema && !Number.isFinite(value))
      throw new TypeError('Ожидалось число');
    if (schema instanceof BooleanSchema && typeof value !== 'boolean')
      throw new TypeError('Ожидалось логическое значение');
    if (
      (schema instanceof DateSchema || schema instanceof VagonSchema) &&
      typeof value !== 'string'
    )
      throw new TypeError('Ожидалась строка');
  }
  for (const rule of schema.validators) {
    if (rule.kind === 'required' && isEmpty(value))
      throw new Error(rule.message ?? 'Обязательно к заполнению');
    if (value == null || value === '') continue;
    const length = Array.isArray(value) ? value.length : String(value).length;
    if (
      (rule.kind === 'maxLength' && length > rule.value) ||
      (rule.kind === 'minLength' && length < rule.value) ||
      (rule.kind === 'max' && typeof value === 'number' && value > rule.value) ||
      (rule.kind === 'min' && typeof value === 'number' && value < rule.value) ||
      (rule.kind === 'pattern' && !new RegExp(rule.value).test(String(value)))
    )
      throw new Error(rule.message ?? 'Недопустимое значение');
  }
  return value;
}
