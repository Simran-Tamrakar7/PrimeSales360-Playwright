// User Roles, Web Users and Profile > Change Password (used by the permission tests)
import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class UserAccessPage extends BasePage {
  static readonly rolesPath = '/define/roles';
  static readonly usersPath = '/define/users';
  static readonly profilePath = '/user/info';

  readonly addWebRoleButton: Locator;
  readonly changePasswordTab: Locator;
  readonly oldPasswordInput: Locator;
  readonly newPasswordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly savePasswordButton: Locator;
  readonly forbiddenMessage: Locator;
  readonly menuModules: Locator;
  readonly menuLinks: Locator;

  constructor(page: Page) {
    super(page);
    // User Roles has two "Add New" buttons: web roles (this one) and mobile app roles
    this.addWebRoleButton = page.locator('button.create-role');

    // Profile page, Change Password tab
    this.changePasswordTab = page.getByRole('link', { name: 'Change Password' });
    const passwordForm = page.locator('form[action$="/user/info/update"]');
    this.oldPasswordInput = passwordForm.locator('[name="old_password"]');
    this.newPasswordInput = passwordForm.locator('[name="password"]');
    this.confirmPasswordInput = passwordForm.locator('[name="password_confirmation"]');
    this.savePasswordButton = passwordForm.getByRole('button', { name: 'Save changes' });

    // 403 page shown when a user opens a page without permission
    this.forbiddenMessage = page.getByText('User does not have the right permissions.');

    // Sidebar: top-level module names and every link
    this.menuModules = page.locator('#main-menu-navigation > li > a');
    this.menuLinks = page.locator('#main-menu-navigation a[href*="/"]');
  }

  // Create a web role with the given permission names (checkbox labels)
  async createRole(name: string, permissions: string[]) {
    await this.open(UserAccessPage.rolesPath);
    await this.page.waitForLoadState('load');
    await this.addWebRoleButton.click();
    await this.field('name').fill(name);
    for (const permission of permissions) {
      await this.openModal.locator('label').filter({ hasText: new RegExp(`^\\s*${permission}\\s*$`) }).locator('input').check();
    }
    return this.submitForm();
  }

  // Create a web user with one role. designation = value of the "Role*" list (e.g. '5' = HR)
  async createUser(user: { fullName: string; username: string; password: string; roleName: string; designation: string }) {
    await this.open(UserAccessPage.usersPath);
    await this.openAddForm();
    await this.fillForm({ fullname: user.fullName, userid: user.username, webpassword: user.password, Pradesh: 'PRADESH 3', role_id: user.designation });
    // The roles list is a select2 box; the hidden <select> behind it is what the form sends
    await this.field('roles[]').selectOption({ label: user.roleName }, { force: true });
    return this.submitForm();
  }

  // Find a user with the server-side search box
  async searchUser(text: string) {
    await this.open(UserAccessPage.usersPath);
    await this.serverSearch.fill(text);
    await Promise.all([this.page.waitForURL(/[?&]search=/), this.serverSearch.press('Enter')]);
  }

  // Delete a record from its row and wait for the "Success" popup
  async deleteRow(text: string) {
    await this.rowAction(text, 'Delete');
    await expect(this.confirmPopup).toContainText('Are you sure?');
    await this.confirmDelete();
    await expect(this.confirmPopup).toContainText('Success');
  }

  // Change the logged-in user's password from the profile page
  async changePassword(oldPassword: string, newPassword: string) {
    await this.open(UserAccessPage.profilePath);
    await this.page.waitForLoadState('load');
    await this.changePasswordTab.click();
    await this.oldPasswordInput.fill(oldPassword);
    await this.newPasswordInput.fill(newPassword);
    await this.confirmPasswordInput.fill(newPassword);
    await Promise.all([this.page.waitForEvent('load'), this.savePasswordButton.click()]);
  }
}
