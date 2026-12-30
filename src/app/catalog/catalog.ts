import { HttpClient } from '@angular/common/http';
import { computed, inject, resource, signal, Type } from '@angular/core';
import { SchemaFn } from '@angular/forms/signals';
import { firstValueFrom, Subject } from 'rxjs';
import type { vtk } from '../schema/vtk-schema';

export interface CatalogItem {
  id: string | number;
  name: string;
}

export interface CatalogConfig<T extends CatalogItem> {
  title: string;
  apiEndpoint: string;
  schema: vtk.Schema<T>;
  create: () => T;
  editComponent: Type<unknown>;
  listComponent?: Type<unknown>;
  selectComponent?: Type<unknown>;
  onApplyValidators?: (form: Parameters<SchemaFn<T>>[0], catalog: Catalog<T>, original?: T) => void;
  localSeed?: readonly T[];
}

export class Catalog<T extends CatalogItem> {
  private readonly http = inject(HttpClient);
  private readonly revision = signal(0);
  private readonly changes = new Subject<{ original: T; value: T | null }>();
  readonly changed = this.changes.asObservable();
  readonly busy = signal(false);
  readonly data = resource({
    params: () => this.revision(),
    loader: async () => {
      const { apiEndpoint, localSeed } = this.config;
      if (localSeed) return this.readLocal();
      const source: unknown = await firstValueFrom(this.http.get<unknown>(apiEndpoint));
      return this.parseRows(source);
    },
  });
  readonly rows = computed(() => (this.data.hasValue() ? this.data.value() : []));

  constructor(readonly config: CatalogConfig<T>) {}

  reload() {
    this.revision.update((n) => n + 1);
  }

  private parseRows(source: unknown): T[] {
    if (!Array.isArray(source)) throw new TypeError('Ожидался массив записей');
    return source.map((row) => this.config.schema.parseChecked(row));
  }

  private readLocal(): T[] {
    const { apiEndpoint, localSeed } = this.config;
    const stored = localStorage.getItem(apiEndpoint);
    return this.parseRows(stored === null ? localSeed : JSON.parse(stored));
  }

  async save(value: T, original?: T) {
    return this.write(this.config.schema.parseChecked(value), original);
  }

  async remove(original: T) {
    return this.write(null, original);
  }

  private async write(value: T | null, original?: T) {
    if (this.busy()) throw new Error('Дождитесь завершения операции');
    this.busy.set(true);
    try {
      const { apiEndpoint, localSeed } = this.config;
      if (localSeed) {
        const rows = this.readLocal();
        const index = rows.findIndex((r) => r.id === original?.id);
        if (original && index < 0) throw new Error('Запись уже удалена');
        if (value && rows.some((r, i) => i !== index && r.id === value.id))
          throw new Error('Такой код уже существует');
        if (!value) rows.splice(index, 1);
        else if (original) rows[index] = value;
        else rows.push(value);
        localStorage.setItem(apiEndpoint, JSON.stringify(rows));
      } else {
        const url = original ? apiEndpoint + '/' + encodeURIComponent(original.id) : apiEndpoint;
        await firstValueFrom(
          !value
            ? this.http.delete(url)
            : original
              ? this.http.put(url, value)
              : this.http.post(url, value),
        );
      }
      if (original) this.changes.next({ original, value });
      this.reload();
    } finally {
      this.busy.set(false);
    }
  }
}
