import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, Routes } from '@angular/router';

const entries = [
  {
    path: 'roads',
    title: 'Дороги',
    loadComponent: () => import('../roads').then((m) => m.RoadsPage),
  },
] satisfies Routes;

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="container py-4">
      <h1 class="mb-4">Справочники</h1>
      <nav class="nav nav-pills mb-4 gap-2" aria-label="Выбор справочника">
        @for (entry of entries; track entry.path) {
          <a
            class="nav-link"
            [routerLink]="entry.path"
            routerLinkActive="active"
            ariaCurrentWhenActive="page"
            >{{ entry.title }}</a
          >
        }
      </nav>
      <router-outlet />
    </main>
  `,
})
class CatalogsPage {
  readonly entries = entries;
}

export const catalogRoutes: Routes = [
  {
    path: '',
    component: CatalogsPage,
    children: [...entries, { path: '', pathMatch: 'full', redirectTo: entries[0].path }],
  },
];
