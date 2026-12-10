import { expect, test } from '@playwright/test';

test.describe('Farmly production landing page and Google-only auth', () => {
  test('renders landing page, cookie consent, 9-language dropdown, mobile drawer, legal modals, and strictly Google-only sign in', async ({
    page,
    isMobile,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Less owning\./i })).toBeVisible();

    // First-time Cookie Consent banner appears and persists after acceptance
    const cookieDialog = page.getByRole('dialog', { name: 'Cookie and local storage consent' });
    await expect(cookieDialog).toBeVisible();
    await cookieDialog.getByRole('button', { name: 'Accept all' }).click();
    await expect(cookieDialog).toBeHidden();
    await page.reload();
    await expect(cookieDialog).toBeHidden();

    // Mobile hamburger drawer opens smoothly with links
    if (isMobile) {
      const toggle = page.getByRole('button', { name: 'Toggle menu' });
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByText('How it works')).toBeVisible();
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    }

    // Strictly no demo shortcuts in header or auth modal
    await expect(page.getByText(/DEMO LISTINGS/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Try demo farmer/i })).toHaveCount(0);

    // Custom 9-language dropdown works smoothly
    const langTrigger = page.getByRole('button', { name: 'Language' });
    await langTrigger.click();
    await expect(page.getByRole('menuitemradio')).toHaveCount(9);
    await page.getByRole('menuitemradio', { name: /Hindi/i }).click();
    await expect(page.getByRole('heading', { name: /कम मालिकाना/i })).toBeVisible();

    await langTrigger.click();
    await page.getByRole('menuitemradio', { name: /Marathi/i }).click();
    await expect(page.getByRole('heading', { name: /कमी मालकी/i })).toBeVisible();

    await langTrigger.click();
    await page.getByRole('menuitemradio', { name: /English/i }).click();

    // Google-only Auth modal: Continue with Google exists, demo profiles strictly removed
    await page.getByRole('button', { name: /Sign in/i }).first().click();
    const authDialog = page.getByRole('dialog', { name: /Welcome to your farming community/i });
    await expect(authDialog).toBeVisible();
    await expect(authDialog.getByRole('button', { name: /Continue with Google/i })).toBeVisible();
    await expect(authDialog.getByRole('button', { name: /Try as a farmer/i })).toHaveCount(0);
    await expect(authDialog.getByRole('button', { name: /Try as an owner/i })).toHaveCount(0);
    await authDialog.getByRole('button', { name: 'Close dialog' }).click();

    // Terms & cancellation policy modal
    await page.getByRole('button', { name: /Terms & cancellation/i }).click();
    await expect(page.getByRole('dialog', { name: /Terms of service & cancellation policy/i })).toBeVisible();
    await page.getByRole('button', { name: 'Close dialog' }).click();

    // FAQ accordion toggles
    const faqButton = page.getByRole('button', {
      name: /When are my phone number and farm address shared\?/i,
    });
    await faqButton.click();
    await expect(faqButton).toHaveAttribute('aria-expanded', 'true');

    expect(errors).toEqual([]);
  });
});
