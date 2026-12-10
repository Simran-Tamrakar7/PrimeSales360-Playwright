// Field Sales Management module pages
import { BasePage, SubPage, SetupList } from './BasePage';

export class FieldSalesPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Field Sales Management';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Outlets Reports', 'Placement Report'], path: '/all/placement/report', title: 'Placement Report' },
    { menu: ['Outlets Reports', 'Give Away Report'], path: '/all/give/away/report', title: 'Give Away Report' },
    { menu: ['Outlets Reports', 'Stock Report'], path: '/all/stock/report', title: 'Sales Stock Report' },
    { menu: ['Outlets Reports', 'Order Report'], path: '/all/order/report', title: 'Order Report' },
    { menu: ['Outlets Reports', 'Latest Stock Report'], path: '/stock/report', title: 'Stock Report' },
    { menu: ['Outlets Reports', 'Visit Report'], path: '/all/visit/reports', title: 'Visit Report' },
    { menu: ['Outlets Reports', 'Outlet Displays'], path: '/outlet-displays', title: 'Outlet Displays' },
    { menu: ['Field Team Reports', 'Daily Visit Report'], path: '/all/user/visit/report', title: 'Sales Stock Report' },
    { menu: ['Field Team Reports', 'Other Visit Report'], path: '/other/visit/report', title: 'Other Visits' },
    { menu: ['Field Team Reports', 'ASM Visit Report'], path: '/asm/visit/report', title: 'ASM Visits' },
    { menu: ['Field Team Reports', 'Visit Report Summary'], path: '/single/visit/reports', title: 'Visit Report' },
    { menu: ['Visit Threshold'], path: '/visit/threshold', title: 'Visit Threshold' },
    { menu: ['Setup Field Sales management', 'Dynamic Messages'], path: '/dynamic-message', title: 'Dynamic Message' },
    { menu: ['Setup Field Sales management', 'Give Away'], path: '/give-away', title: 'Give Away' },
    { menu: ['Setup Field Sales management', 'Sales Person'], path: '/define/sales/person', title: 'Sales Person' },
    { menu: ['Setup Field Sales management', 'Staffs'], path: '/define/staff', title: 'Sales Person' },
    { menu: ['Setup Field Sales management', 'Outlet Names'], path: '/define/shop/name', title: 'Shops' },
    { menu: ['Setup Field Sales management', 'New Outlets'], path: '/new/outlet/lists', title: 'New Outlets' },
    { menu: ['Setup Field Sales management', 'Outlet Groups'], path: '/outlet-category-groups', title: 'Outlet Category Name List' },
    { menu: ['Setup Field Sales management', 'Route Name'], path: '/define/route/name', title: 'Visit Route' },
    { menu: ['Setup Field Sales management', 'Set SESO Routes'], path: '/set/all/visit/routes', title: 'Sales Route' },
    { menu: ['Setup Field Sales management', 'SESO Areas'], path: '/set/all/area/routes', title: 'User Area' },
    { menu: ['Setup Field Sales management', 'Shop Route'], path: '/visit/routes', title: 'Route List' },
    { menu: ['Setup Field Sales management', 'Merge Outlet'], path: '/all/outlet/merge', title: 'Merge Shops' },
    { menu: ['Outlet Agreements'], path: '/outlet-agreements', title: 'Outlet Agreements' },
  ];

  // Setup lists used for add / edit / delete tests (messages as seen in the app)
  static readonly setupLists: SetupList[] = [
    {
      name: 'Give Away',
      path: '/give-away',
      nameField: 'title',
      fields: {},
      editField: 'title',
      requiredMessages: ['The title field is required.'],
    },
    {
      name: 'Dynamic Messages',
      path: '/dynamic-message',
      nameField: 'message',
      // Saved as "In Active" so the test message never reaches the mobile app
      fields: { type: 'qa-auto', sub_type: 'qa-auto', status: '0' },
      editField: 'message',
      requiredMessages: [],
    },
    {
      name: 'Outlet Category Groups',
      path: '/outlet-category-groups',
      nameField: 'group_name',
      fields: { category: 'MT', sub_category: 'departmental stores', 'sub_sub_category[]': 'a' },
      editField: 'group_name',
      requiredMessages: [],
    },
  ];
}