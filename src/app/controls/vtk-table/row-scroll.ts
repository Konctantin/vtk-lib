import { CdkVirtualScrollViewport, VirtualScrollStrategy } from '@angular/cdk/scrolling';
import { computed, signal, Signal } from '@angular/core';
import { distinctUntilChanged, Subject } from 'rxjs';

// Rows start at the minimum height. Only taller editors need a measurement,
// keyed by record so that sorting and filtering don't move errors to other rows.
export class RowScroll implements VirtualScrollStrategy {
  private readonly viewport = signal<CdkVirtualScrollViewport | null>(null);
  private readonly index = new Subject<number>();
  readonly scrolledIndexChange = this.index.pipe(distinctUntilChanged());
  private readonly extra = signal(new Map<unknown, number>());
  private readonly offsets = computed(() => {
    const keys = this.keys();
    const extra = this.extra();
    if (!keys || !extra.size) return null;
    const offsets = [0];
    for (const key of keys) {
      offsets.push(offsets[offsets.length - 1] + this.size() + (extra.get(key) ?? 0));
    }
    return offsets;
  });

  constructor(
    private readonly size: Signal<number>,
    private readonly keys: Signal<readonly unknown[] | null>,
  ) {}

  offset(index: number) {
    return this.offsets()?.[index] ?? index * this.size();
  }

  measure(rows: readonly { index: number; height: number }[]) {
    const keys = this.keys();
    if (!keys) return;
    const current = this.extra();
    let next: Map<unknown, number> | undefined;
    for (const { index, height } of rows) {
      if (index >= keys.length) continue;
      const key = keys[index];
      const delta = Math.max(0, height - this.size());
      if (delta === (current.get(key) ?? 0)) continue;
      next ??= new Map(current);
      if (delta) next.set(key, delta);
      else next.delete(key);
    }
    if (next) this.extra.set(next);
  }

  attach(viewport: CdkVirtualScrollViewport) {
    this.viewport.set(viewport);
    this.onDataLengthChanged();
  }
  detach() {
    this.viewport.set(null);
    this.index.complete();
  }
  onDataLengthChanged() {
    const viewport = this.viewport();
    if (!viewport) return;
    viewport.setTotalContentSize(this.offset(viewport.getDataLength()));
    this.onContentScrolled();
  }
  private indexAt(offset: number, count: number) {
    if (!this.offsets()) return Math.floor(offset / this.size());
    let low = 0,
      high = count;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (this.offset(mid + 1) <= offset) low = mid + 1;
      else high = mid;
    }
    return low;
  }
  onContentScrolled() {
    const viewport = this.viewport();
    if (!viewport) return;
    const count = viewport.getDataLength();
    const height = viewport.getViewportSize();
    const top = Math.max(0, Math.min(viewport.measureScrollOffset(), this.offset(count) - height));
    const first = this.indexAt(top, count);
    const buffer = 5;
    const start = Math.max(0, first - buffer);
    const end = Math.min(count, this.indexAt(top + height, count) + 1 + buffer);
    viewport.setRenderedRange({ start, end });
    viewport.setRenderedContentOffset(this.offset(start));
    this.index.next(first);
  }
  onContentRendered() {}
  onRenderedOffsetChanged() {}
  scrollToIndex(index: number, behavior: ScrollBehavior) {
    this.viewport()?.scrollToOffset(this.offset(index), behavior);
  }
}
