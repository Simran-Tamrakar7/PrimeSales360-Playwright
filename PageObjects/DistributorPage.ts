// Distributor module pages
import { BasePage, SubPage } from './BasePage';

export class DistributorPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Distributor';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Daily Sales'], path: '/distributor/daily/sales', title: 'Daily Sales Report' },
    { menu: ['Complementary Liquor'], path: '/outlet/complementary/sales', title: 'Daily Sales Report' },
    { menu: ['No Daily Sales'], path: '/no/daily/sales', title: 'No Daily Sales Report' },
    { menu: ['Distributor List'], path: '/distributor', title: 'Distributor' },
    { menu: ['Distributor order report'], path: '/distributors/order/report', title: 'Distributor Reports' },
    { menu: ['Distributor order report by product'], path: '/distributors/order/report/according/to/product', title: 'Distributor Reports By Product' },
    { menu: ['Order creation'], path: '/order/creation', title: 'OrderCreation' },
    { menu: ['Distributor Orders'], path: '/depot/order/report', title: 'Order Report' },
    { menu: ['LC Report'], path: '/lc/reports', title: 'Lc Report' },
    { menu: ['Distributor Order', 'DCM Verification'], path: '/distributor/dcm/order/verification', title: 'Order Report' },
    { menu: ['Distributor Order', 'Account Verification'], path: '/distributor/account/order/verification', title: 'Order Report' },
    { menu: ['Distributor Order', 'Dispatch Verification'], path: '/distributor/dispatch/order/verification', title: 'Order Report' },
    { menu: ['Distributor Order', 'ASM Dispatch Verification'], path: '/distributor/asm/order/verification', title: 'Order Report' },
    { menu: ['Distributor Setup', 'All Distributor'], path: '/distributor', title: 'Distributor' },
    { menu: ['Distributor Setup', 'Depot'], path: '/depot', title: 'Depot' },
  ];
}
