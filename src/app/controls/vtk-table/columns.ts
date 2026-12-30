import {
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  Directive,
  InjectionToken,
  input,
  Signal,
  TemplateRef,
} from '@angular/core';

export interface VtkTableColumn {
  fieldName: string;
  header: string;
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  wordWrap?: boolean;
  template?: TemplateRef<unknown>;
}

type ColumnNode = VtkTableColumn | { header: string; children: ColumnNode[] };
export const COLUMN = new InjectionToken<{ definition: Signal<ColumnNode> }>('vtk-table column');

@Directive({
  selector: 'vtk-table-column',
  providers: [{ provide: COLUMN, useExisting: VtkTableColumnComponent }],
})
export class VtkTableColumnComponent {
  readonly fieldName = input.required<string>();
  readonly header = input.required<string>();
  readonly width = input<string | number>();
  readonly align = input<VtkTableColumn['align']>('left');
  readonly wordWrap = input(false, { transform: booleanAttribute });
  private readonly template = contentChild(TemplateRef);
  readonly definition = computed<VtkTableColumn>(() => ({
    fieldName: this.fieldName(),
    header: this.header(),
    width: this.width(),
    align: this.align(),
    wordWrap: this.wordWrap(),
    template: this.template(),
  }));
}

@Directive({
  selector: 'vtk-table-column-group',
  providers: [{ provide: COLUMN, useExisting: VtkTableColumnGroupComponent }],
})
export class VtkTableColumnGroupComponent {
  readonly header = input.required<string>();
  private readonly children = contentChildren(COLUMN);
  readonly definition: Signal<ColumnNode> = computed(() => ({
    header: this.header(),
    children: this.children().map((child) => child.definition()),
  }));
}

interface HeaderCell {
  header: string;
  start: number;
  span: number;
  column?: VtkTableColumn;
}

// Leaf positions are shared by every header level and the virtual rows.
export function layoutColumns(nodes: readonly ColumnNode[]) {
  const columns: VtkTableColumn[] = [];
  const levels: HeaderCell[][] = [];
  function visit(node: ColumnNode, depth: number) {
    const start = columns.length;
    const row = (levels[depth] ??= []);
    if ('children' in node) {
      for (const child of node.children) visit(child, depth + 1);
      if (columns.length > start)
        row.push({ header: node.header, start, span: columns.length - start });
    } else {
      columns.push(node);
      row.push({ header: node.header, start, span: 1, column: node });
    }
  }
  for (const node of nodes) visit(node, 0);
  return { columns, levels: levels.filter((row) => row.length) };
}
