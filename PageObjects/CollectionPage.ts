// Collection Management module pages
import { BasePage } from './BasePage';

export class CollectionPage extends BasePage {
  // Sidebar module name
  static readonly moduleName = 'Collection Management';

  // Menu items that currently have no URL
  static readonly menuWithoutUrl: string[][] = [
    ['Open Credit'],
    ['Cash'],
    ['Report'],
  ];
}
