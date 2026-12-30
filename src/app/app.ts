import {
  Component,
  ChangeDetectionStrategy,
  DOCUMENT,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  styleUrl: './app.scss',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  readonly themes = [
    { value: 'auto', label: 'Авто', icon: 'bi-circle-half' },
    { value: 'dark', label: 'Тёмная', icon: 'bi-moon-stars' },
    { value: 'light', label: 'Светлая', icon: 'bi-sun' },
  ] as const;
  private readonly document = inject(DOCUMENT);
  private readonly media = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);
  readonly theme = signal(this.readTheme());
  readonly activeTheme = computed(() =>
    this.theme() === 'auto' ? (this.systemDark() ? 'dark' : 'light') : this.theme(),
  );

  constructor() {
    const update = (event: MediaQueryListEvent) => this.systemDark.set(event.matches);
    this.media?.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => this.media?.removeEventListener('change', update));
    effect(() => this.document.documentElement.setAttribute('data-bs-theme', this.activeTheme()));
  }

  private readTheme(): Theme {
    try {
      const saved = this.document.defaultView?.localStorage.getItem('vtk-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Storage can be disabled in private browsing.
    }
    return 'auto';
  }

  selectTheme(theme: Theme) {
    this.theme.set(theme);
    try {
      this.document.defaultView?.localStorage.setItem('vtk-theme', theme);
    } catch {
      // Keep the in-memory selection when storage is unavailable.
    }
  }
}
type Theme = 'auto' | 'dark' | 'light';
