import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'table',
    title: 'Таблица',
    loadComponent: () => import('./controls/vtk-table/example').then((m) => m.TableExample),
  },
  {
    path: 'controls',
    title: 'Поля ввода',
    loadComponent: () => import('./controls/examples').then((m) => m.ControlsExample),
  },
  { path: 'catalogs', loadChildren: () => import('./catalog/routes').then((m) => m.catalogRoutes) },
  { path: '', pathMatch: 'full', redirectTo: 'controls' },
];
