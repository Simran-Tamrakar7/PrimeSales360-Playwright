// Factory module pages
import { BasePage, SubPage } from './BasePage';

export class FactoryPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Factory';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Factory List'], path: '/factory', title: 'Factory' },
    { menu: ['Factory Orders'], path: '/factory/order/report', title: 'Order Report' },
    { menu: ['Factory Excise'], path: '/factory/excise/report', title: 'Excise Reports' },
    { menu: ['Excise Setup', 'Excise Rate'], path: '/excise/rate/setup', title: 'Excise Rate' },
    { menu: ['Factory Setup', 'All Factories'], path: '/factory/names', title: 'Factory' },
  ];

  // Menu items that currently have no URL
  static readonly menuWithoutUrl: string[][] = [
    ['Finished Goods'],
  ];
}
