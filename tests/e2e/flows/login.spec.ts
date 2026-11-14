import { expect, test } from '@playwright/test';
import { installCatalogMocks, loginToCatalog } from '../catalog-mocks';

test('mocked JWT login opens home without persisting credentials', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await installCatalogMocks(page);
  await loginToCatalog(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Test Member');
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => /token|refresh|access/.test(key)),
    ),
  ).toEqual([]);
  expect(errors).toEqual([]);
});
