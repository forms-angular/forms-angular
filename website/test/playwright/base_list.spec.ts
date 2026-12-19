import { test, expect, type Page } from '@playwright/test';

test.describe('Base list', () => {

    test.beforeEach(async ({ page }: { page: Page }) => {
        await page.setViewportSize({ width: 1024, height: 768 });
    });

    test('should list all the records', async ({ page }: { page: Page }) => {
        await page.goto('/#/a_unadorned_schema');
        await expect(page.locator('a .list-item').first()).toContainText(/TestPerson/);
    });

    test('should support the listOrder option', async ({ page }: { page: Page }) => {
        await page.goto('/#/g_conditional_field');
        await page.waitForLoadState('networkidle');
        const list = page.locator('.list-item');
        await expect(list.first()).toBeVisible();
        await expect(await list.count()).toBeGreaterThan(8);
        await expect(page.locator('.list-item>.span6:first-child').nth(7)).toContainText('Smith08');
    });

    test('should support the model name override', async ({ page }: { page: Page }) => {
        await page.goto('/#/h_deep_nesting');
        await expect(page.locator('h1')).toContainText(/^Nesting /);
    });

    test('should support dropdown text override', async ({ page }: { page: Page }) => {
        await page.goto('/#/b_enhanced_schema');
        await expect(page.locator('li.dropdown.mcdd')).toContainText('Custom Dropdown');
    });

    test('should revert to normal model descriptions', async ({ page }: { page: Page }) => {
        await page.goto('/#/d_array_example');
        await expect(page.locator('h1')).toContainText('D Array Example');
    });

    test('should support the model name override with bespoke formschema', async ({ page }: { page: Page }) => {
        await page.goto('/#/b_enhanced_schema/justnameandpostcode');
        await expect(page.locator('h1')).toContainText('Another override');
        await expect(page.locator('li.dropdown.mcdd')).toContainText('Custom 2nd Level');
    });

    test('should let user create a new record', async ({ page }: { page: Page }) => {
        await page.goto('/#/b_enhanced_schema');
        await page.locator('#newBtn').click();
        await expect(page.locator('#cg_f_website label')).toContainText('Website');
    });

    test('should keep fixed header flush below navbar when scrolling', async ({ page }: { page: Page }) => {
        await page.goto('/#/g_conditional_field');
        await page.waitForLoadState('networkidle');
        await expect(page.locator('.list-item').first()).toBeVisible();
        await page.evaluate(() => window.scrollTo(0, 300));

        const metrics = await page.evaluate(() => {
            const navbar = document.querySelector('.navbar-fixed-top');
            const header = document.querySelector('.list-header');
            const navRect = navbar ? navbar.getBoundingClientRect() : { bottom: 0 };
            const headerRect = header ? header.getBoundingClientRect() : { top: 999, bottom: 0 };
            const headerStyle = header ? window.getComputedStyle(header) : null;
            return {
                navBottom: navRect.bottom,
                headerTop: headerRect.top,
                headerMarginTop: headerStyle ? parseFloat(headerStyle.marginTop) : -1,
                headerBg: headerStyle ? headerStyle.backgroundColor : ''
            };
        });

        expect(metrics.headerMarginTop).toBe(0);
        expect(metrics.headerTop).toBeLessThanOrEqual(metrics.navBottom + 1);
        expect(metrics.headerBg).not.toBe('rgba(0, 0, 0, 0)');
    });

    test('should filter documents using the Find input across any list field', async ({ page }: { page: Page }) => {
        await page.goto('/#/g_conditional_field');
        await page.waitForLoadState('networkidle');
        const items = page.locator('.list-item');
        await expect(items.first()).toBeVisible();
        const initialCount = await items.count();
        expect(initialCount).toBeGreaterThan(8);

        const findInput = page.locator('#listFindInput');
        await expect(findInput).toBeVisible();

        // Match first list field (surname), case-insensitive
        await findInput.fill('smith97');
        await expect(items).toHaveCount(1);
        await expect(items.first()).toContainText('Smith97');

        // Match second list field (forename), substring
        await findInput.fill('hn03');
        await expect(items).toHaveCount(1);
        await expect(items.first()).toContainText('John03');

        // Clearing filter restores full list
        await findInput.fill('');
        await expect(items).toHaveCount(initialCount);
    });

});
