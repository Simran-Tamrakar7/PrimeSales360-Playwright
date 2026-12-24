// Reports module pages
import { BasePage, SubPage } from './BasePage';

export class ReportsPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Reports';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Distributor Reports', 'Distributor'], path: '/get/distributor/reports', title: 'Distributor' },
    { menu: ['Executive Reports', 'Competitor Report'], path: '/get/dynamic/reports', title: 'Competitor Weightage Report' },
    { menu: ['Executive Reports', 'Availability Report'], path: '/get/availability/reports', title: 'Availability Report' },
    { menu: ['Executive Reports', 'Combined Report'], path: '/combined/report', title: 'Combined Report' },
    { menu: ['Graph & Map', 'SESO Activities Map'], path: '/seo/visit/summary', title: 'SEO Visit Summary' },
    { menu: ['Graph & Map', 'All Shop Map'], path: '/all/shop/maps', title: 'Outlet Universe Map' },
    { menu: ['Graph & Map', 'Attendance Report'], path: '/attendance/reports', title: 'Attendance Report' },
    { menu: ['Graph & Map', 'City Attendance'], path: '/city/attendance/maps', title: 'City Attendance' },
    { menu: ['Graph & Map', 'Attendance'], path: '/se/so/report', title: 'Attendance Report' },
    { menu: ['Graph & Map', 'Liquor Availability'], path: '/all/liquor/maps', title: 'Liquor Availability' },
    { menu: ['Graph & Map', 'Survey Report'], path: '/graphical/reports', title: 'Graph Report' },
    { menu: ['Graph & Map', 'Staff KYA Report'], path: '/staffs/kya/report', title: 'Talent Dashboard' },
  ];
}
