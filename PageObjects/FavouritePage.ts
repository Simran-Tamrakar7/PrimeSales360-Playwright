// Favourite module pages
import { BasePage, SubPage } from './BasePage';

export class FavouritePage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Favourite';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Competitor Report'], path: '/get/dynamic/reports', title: 'Competitor Weightage Report' },
    { menu: ['Competitor Detailed Report'], path: '/get/competitor/detail/reports', title: 'Competitor Detailed Report' },
    { menu: ['Availability Report'], path: '/get/availability/reports', title: 'Availability Report' },
    { menu: ['Sales Visit Analytics'], path: '/sales/visit/analytics', title: 'Sales Visit Analytics Report' },
    { menu: ['SE SO Visit/Area'], path: '/sales/visit/area', title: 'Staff Visit / Area Report' },
    { menu: ['EOD Report'], path: '/employee/eod/report', title: 'EOD Report' },
  ];
}
