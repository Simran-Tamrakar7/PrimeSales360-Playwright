// Cheque Management module pages
import { BasePage, SubPage } from './BasePage';

export class ChequePage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Cheque Management';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Post Dated Cheque (PDC)'], path: '/cheques', title: 'Cheque' },
  ];
}
