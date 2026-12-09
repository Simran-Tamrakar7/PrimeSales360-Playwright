// Stores module pages
import { BasePage, SubPage } from './BasePage';

export class StoresPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Stores';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['All Stores'], path: '/store/names', title: 'Depots' },
    { menu: ['stores List'], path: '/store', title: 'Stores' },
  ];
}
