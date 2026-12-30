import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'filterHighlight' })
export class FilterHighlightPipe implements PipeTransform {
  // Odd segments are matches. Angular escapes both matches and plain text.
  transform(value: unknown, query: string): string[] {
    const text = String(value ?? '');
    if (!query) return [text];
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.split(new RegExp('(' + escaped + ')', 'gi'));
  }
}
