import { test, expect } from '@playwright/test';
import { setScenario, shot } from '../helpers';

// Student edition: Meta/WABA fields left the /setup wizard. WhatsApp providers
// (Zernio / Uazapi) are connected post-login in Settings → Credenciais.
// These tests lock that regression: no Step-4 Meta UI on /setup.

test.beforeEach(async ({ page }) => setScenario(page, 'default'));

test('setup wizard has no Meta Phone Number ID / Salvar e finalizar Step 4', async ({ page }) => {
  await page.goto('/setup');
  await expect(page.getByRole('heading', { name: 'Agentise CRM' })).toBeVisible();
  await expect(page.getByText('Meta Phone Number ID')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Salvar e finalizar' })).toHaveCount(0);
  await expect(page.getByText('APIs da aplicacao')).toHaveCount(0);
  await shot(page, 'no-meta-step4');
});

test('step indicator only lists PREPARAR, CREDENCIAIS, BOOTSTRAP', async ({ page }) => {
  await page.goto('/setup');
  await expect(page.getByText('PREPARAR', { exact: true })).toBeVisible();
  await expect(page.getByText('CREDENCIAIS', { exact: true })).toBeVisible();
  await expect(page.getByText('BOOTSTRAP', { exact: true })).toBeVisible();
  await expect(page.getByText('APIS', { exact: true })).toHaveCount(0);
});

test('?step=4 cannot jump into a removed Meta credentials gate', async ({ page }) => {
  await page.goto('/setup?step=4');
  await expect(page.getByRole('heading', { name: 'Agentise CRM' })).toBeVisible();
  await expect(page.getByText('Confirme o login do owner')).toHaveCount(0);
  await expect(page.getByPlaceholder('email do owner')).toHaveCount(0);
});
