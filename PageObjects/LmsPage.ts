// LMS module pages
import { BasePage, SubPage } from './BasePage';

export class LmsPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'LMS';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['LMS (Learning Management System)'], path: '/alllms', title: 'LMS Lists' },
  ];
}
