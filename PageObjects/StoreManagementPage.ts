// Store Management module pages
import { BasePage, SubPage } from './BasePage';

export class StoreManagementPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Store Management';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Store Setup', 'Depot'], path: '/depot', title: 'Depot' },
    { menu: ['Store Setup', 'Excise Pay'], path: '/excise/pay', title: 'Pay' },
    { menu: ['Store Setup', 'Employee excel'], path: '/employee/excel/import/page', title: 'Stock Add' },
    { menu: ['Store Setup', 'Add Stock'], path: '/add/stock/all', title: 'Stores' },
  ];

  // Menu items that currently have no URL
  static readonly menuWithoutUrl: string[][] = [
    ['Defect goods'],
    ['Work in Progress'],
    ['Goods return'],
    ['Store Setup', 'Opening Stock'],
  ];
}
