// Primes Sales Management module pages
import { BasePage, SubPage, ListTable } from './BasePage';

export class PrimeSalesPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Primes Sales Management';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Prime Sales Setup', 'Factory Names'], path: '/factory/names', title: 'Factory' },
    { menu: ['Prime Sales Setup', 'Distributor Names'], path: '/distributor/names', title: 'Distributors' },
    { menu: ['Prime Sales Setup', 'Liquor Products'], path: '/define/liquor/products', title: 'Liquor Products' },
    { menu: ['Prime Sales Setup', 'All Depots'], path: '/depot/names', title: 'Depots' },
  ];

  // List pages for read-only search / page size / pagination tests
  static readonly listTables: ListTable[] = [
    { name: 'Liquor Products', path: '/define/liquor/products', type: 'client', searchColumn: 1 },
    { name: 'Distributor Names', path: '/distributor/names', type: 'server', searchColumn: 1 },
  ];
}
