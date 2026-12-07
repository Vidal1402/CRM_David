import { test, expect } from '@playwright/test';
import { CORE, setScenario, shot } from '../helpers';

// Re-opening /setup for an already-configured project must hydrate from the
// idempotent _bootstrap_state checkpoints WITHOUT re-running the real bootstrap.
// After hydration, waitForAppLive redirects to /dashboard (then may bounce to
// /setup when VITE_* are empty). Bootstrap heading is transient — assert via
// network calls instead of a sticky UI state.
test('re-opening Step 3 on a configured project hydrates without re-bootstrapping', async ({ page }) => {
  await setScenario(page, 'idempotent');

  await page.addInitScript((core) => {
    window.localStorage.setItem(
      'agentise.setup.step2',
      JSON.stringify({
        supabase_url: core.supabase_url,
        supabase_pat: core.supabase_pat,
        supabase_anon_key: core.supabase_anon_key,
        supabase_service_role_key: core.supabase_service_role_key,
        vercel_token: core.vercel_token,
        owner_email: core.owner_email,
      }),
    );
  }, CORE);

  const calls: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/api/')) calls.push(`${r.method()} ${u.pathname}`);
  });

  await page.goto('/setup?step=3');

  // Status hydration runs; health probe follows because redeploy_triggered is set.
  await expect.poll(() => calls.some((c) => c.includes('/api/bootstrap-status')), {
    timeout: 10_000,
  }).toBe(true);
  await expect.poll(() => calls.some((c) => c === 'GET /api/health'), {
    timeout: 10_000,
  }).toBe(true);

  // Wizard leaves ?step=3 after health 200 (dashboard, then possibly /setup).
  await expect.poll(() => !page.url().includes('step=3'), { timeout: 15_000 }).toBe(true);
  await shot(page, 'idempotent-step3');

  // CRITICAL: the destructive bootstrap was never re-invoked.
  expect(calls.some((c) => c === 'POST /api/bootstrap')).toBe(false);
});
