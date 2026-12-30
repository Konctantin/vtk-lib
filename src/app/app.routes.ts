import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'controls',
    title: 'Поля ввода',
    loadComponent: () => import('./controls/examples').then((m) => m.ControlsExample),
  },
  { path: 'catalogs', loadChildren: () => import('./catalog/routes').then((m) => m.catalogRoutes) },
  { path: '', pathMatch: 'full', redirectTo: 'controls' },
];
