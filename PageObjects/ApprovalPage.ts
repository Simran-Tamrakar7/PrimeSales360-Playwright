// Approval module pages
import { BasePage, SubPage } from './BasePage';

export class ApprovalPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Approval';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Approval List'], path: '/all/approvals', title: 'Approval Lists' },
    { menu: ['Approval Finance'], path: '/list/approvals', title: 'Approval Lists' },
    { menu: ['Approval Settled'], path: '/approved/approvals', title: 'Approved Expenses' },
  ];
}
