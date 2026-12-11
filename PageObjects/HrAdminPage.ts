// HR & Admin module pages
import { BasePage, SubPage, SetupList, ListTable } from './BasePage';

export class HrAdminPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'HR & Admin';

  // Pages under this module (title = breadcrumb text)
  static readonly subPages: SubPage[] = [
    { menu: ['Administration', 'TADA & Leave', 'Travel Category'], path: '/travel-category', title: 'Travel Category' },
    { menu: ['Administration', 'TADA & Leave', 'Travel Expense Category'], path: '/travel-expense-category', title: 'Travel Expense Category' },
    { menu: ['Administration', 'TADA & Leave', 'Approval Modify'], path: '/approved/lists', title: 'Approved Lists' },
    { menu: ['Administration', 'TADA & Leave', 'Special Approval'], path: '/user/special/approval', title: 'Special Approval' },
    { menu: ['Administration', 'TADA & Leave', 'User Leaves'], path: '/user/leaves', title: 'User Leave Lists' },
    { menu: ['Administration', 'TADA & Leave', 'Users Leave Balance'], path: '/users/leave/balance', title: 'User Leave Balance' },
    { menu: ['Administration', 'TADA & Leave', 'TADA Report'], path: '/tada/monthly-report', title: 'Monthly Report' },
    { menu: ['Administration', 'TADA & Leave', 'Other Expenses'], path: '/monthly-user-expenses', title: 'User Expenses' },
    { menu: ['Administration', 'TADA & Leave', 'TADA Dashboard'], path: '/tada/compiled-report', title: 'Compiled Report' },
    { menu: ['Administration', 'TADA & Leave', 'Monthly Allowance'], path: '/monthly-allowance', title: 'Monthly Allowance' },
    { menu: ['Administration', 'TADA & Leave', 'Annual Allowance Report'], path: '/monthly-allowance/annual-report', title: 'Annual Summary' },
    { menu: ['Administration', 'TADA & Leave', 'TADA Summary'], path: '/tada/summary', title: 'Tada Summary' },
    { menu: ['Administration', 'TADA & Leave', 'CM DCM Tada Report'], path: '/tada/report/cm-dcm', title: 'Tada' },
    { menu: ['Administration', 'TADA & Leave', 'Reset Leaves'], path: '/tada/leave/counters', title: 'Reset User Leaves' },
    { menu: ['Administration', 'TADA & Leave', 'User Overtime'], path: '/user/overtime/details', title: 'User Overtime' },
    { menu: ['Administration', 'SESO Activities Map'], path: '/seo/visit/summary', title: 'SEO Visit Summary' },
    { menu: ['Administration', 'Outlet Names'], path: '/define/shop/name', title: 'Shops' },
    { menu: ['Administration', 'SESO Areas'], path: '/set/all/area/routes', title: 'User Area' },
    { menu: ['Report', 'Admin reports'], path: '/mgmt/stock/report', title: 'Sales Stock Report' },
    { menu: ['Virtual Library', 'Book Category'], path: '/book-category', title: 'All Categories' },
    { menu: ['Virtual Library', 'Books'], path: '/virtual-library', title: 'Book Lists' },
    { menu: ['Virtual Library', 'Requested Books'], path: '/virtual-library/request/list', title: 'User Book Request' },
    { menu: ['HR & Admin Setup', 'General Settings'], path: '/admin/general-setting', title: 'General Settings' },
    { menu: ['HR & Admin Setup', 'Expense Type'], path: '/expense-type', title: 'Expense Type' },
    { menu: ['HR & Admin Setup', 'Set Holidays'], path: '/admin/holidays', title: 'Holiday List' },
    { menu: ['HR & Admin Setup', 'Monthly User Expenses'], path: '/monthly-user-expenses', title: 'User Expenses' },
    { menu: ['HR & Admin Setup', 'Bank Names'], path: '/define/bank/names', title: 'Bank Names' },
    { menu: ['HR & Admin Setup', 'Web Attendance'], path: '/apply/web/attendance', title: 'Web Attendance' },
    { menu: ['HR & Admin Setup', 'User Roles'], path: '/define/roles', title: 'User Roles' },
    { menu: ['HR & Admin Setup', 'Roles Allowances'], path: '/define/role/allowances', title: 'User Role Allowances' },
    { menu: ['HR & Admin Setup', 'Department Names'], path: '/department/names', title: 'Department Name List' },
    { menu: ['HR & Admin Setup', 'Organization Grades'], path: '/organization/grade/names', title: 'Grade Lists' },
    { menu: ['HR & Admin Setup', 'Department Allowances'], path: '/define/department/allowances', title: 'Grade Allowances' },
    { menu: ['HR & Admin Setup', 'Department Expenses'], path: '/define/department/expenses', title: 'Department Expenses' },
    { menu: ['HR & Admin Setup', 'Web Users'], path: '/define/users', title: 'Users' },
    { menu: ['HR & Admin Setup', 'Company Names'], path: '/company/names', title: 'Company Name List' },
    { menu: ['HR & Admin Setup', 'Company Branches'], path: '/company/branches', title: 'Company Branch List' },
    { menu: ['HR & Admin Setup', 'Certificate Request'], path: '/employees/certificate/request', title: 'Employee Certificate Request' },
    { menu: ['HR & Admin Setup', 'FAQS'], path: '/faqs', title: 'Frequently Asked Questions List' },
  ];

  // Pages that cannot be tested right now, with the reason
  // Pages skipped with a reason (empty now: Virtual Library was fixed by the developer on 2026-12-11)
  static readonly blocked: Record<string, string> = {};

  // Setup lists used for add / edit / delete tests (messages as seen in the app)
  static readonly setupLists: SetupList[] = [
    {
      name: 'Bank Names',
      path: '/define/bank/names',
      nameField: 'bank_name',
      fields: { branch_name: 'QA-AUTO Branch' },
      editField: 'branch_name',
      requiredMessages: ['The bank name field is required.', 'The branch name field is required.'],
      createdMessage: 'Bank Name added',
      updatedMessage: 'Bank Name updated',
      deletedMessage: 'Bank deleted.',
    },
    {
      name: 'Travel Expense Category',
      path: '/travel-expense-category',
      nameField: 'name',
      fields: { description: 'QA-AUTO description' },
      editField: 'description',
      requiredMessages: ['The name field is required.'],
    },
    {
      name: 'Travel Category',
      path: '/travel-category',
      nameField: 'name',
      fields: { description: 'QA-AUTO description', category: 'QA-AUTO' },
      editField: 'description',
      requiredMessages: ['The name field is required.'],
    },
    {
      name: 'Department Names',
      path: '/department/names',
      nameField: 'departmentName',
      fields: { parent_id: '5' }, // parent: HR
      editField: 'departmentName',
      requiredMessages: ['The department name field is required.'],
      deletedMessage: 'Department deleted successfully.',
    },
    {
      name: 'Organization Grades',
      path: '/organization/grade/names',
      nameField: 'grade_name',
      fields: { parent_id: '11' }, // parent: Officer
      editField: 'grade_name',
      requiredMessages: [],
      serverSearch: true,
      // Checked by hand on 2026-12-10: create and edit work, Delete posts to /grade/modify (HTTP 405)
      lifecycleBlocked: 'Delete is broken (posts to /grade/modify, HTTP 405, "Something went wrong!"), so a test record could not be removed',
    },
    {
      name: 'Company Names',
      path: '/company/names',
      nameField: 'company_name',
      fields: {},
      editField: 'company_name',
      requiredMessages: [],
      serverSearch: true,
    },
    {
      name: 'Company Branches',
      path: '/company/branches',
      nameField: 'branch_name',
      fields: { in_time: '10:00', out_time: '17:30' },
      editField: 'branch_name',
      requiredMessages: [],
      serverSearch: true,
    },
    {
      name: 'FAQs',
      path: '/faqs',
      nameField: 'question',
      fields: {},
      richText: { answer: 'QA-AUTO answer' }, // the answer box is a rich-text editor
      editField: 'question',
      requiredMessages: [],
    },
    {
      name: 'Book Category',
      path: '/book-category',
      nameField: 'category_name',
      // No parent on purpose: a top-level category (level 0). A sub-category crashed these pages
      // on 2026-12-10 (bug 1, fixed on 2026-12-11), so the test does not add one.
      fields: {},
      editField: 'category_name',
      requiredMessages: [],
    },
  ];

  // List pages for read-only search / page size / pagination tests
  static readonly listTables: ListTable[] = [
    { name: 'Set Holidays', path: '/admin/holidays', type: 'client', searchColumn: 1 },
    { name: 'Bank Names', path: '/define/bank/names', type: 'client', searchColumn: 1 },
    { name: 'Department Allowances', path: '/define/department/allowances', type: 'client', searchColumn: 1 },
    { name: 'Certificate Request', path: '/employees/certificate/request', type: 'client', searchColumn: 1 },
    { name: 'FAQs', path: '/faqs', type: 'client', searchColumn: 1 },
    { name: 'Web Users', path: '/define/users', type: 'server', searchColumn: 1 },
    { name: 'Organization Grades', path: '/organization/grade/names', type: 'server', searchColumn: 1 },
  ];
}
