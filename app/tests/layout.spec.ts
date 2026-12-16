import {test, expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

// Fulfill built assets in-process: no web server and no engine credentials.
for (const width of [390, 760, 1440]) for (const theme of ['light', 'dark', 'system']) {
  test(`${width}px ${theme}`, async ({page}, testInfo) => {
    await page.setViewportSize({width, height: 900});
    await page.emulateMedia({colorScheme: 'dark'});
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(({theme}) => {
      if (window !== window.top) return;
      localStorage.setItem('dicomqc-theme', theme);
      const job = {id: 'example', created: 1700000000, mode: 'scan', example: null, status: 'completed',
        audit_exit_code: 2, summary: {errors: 9, warnings: 4, files_scanned: 12, skipped_files: 1},
        artifacts: ['nested/report-with-a-long-filename.html'], message: null, log: [
          {at: 1700000000, event: 'queued'}, {at: 1700000001, event: 'started'},
          {at: 1700000002, event: 'reading'}, {at: 1700000003, event: 'completed'},
        ]};
      Object.assign(window, {isTauri: true, __TAURI_INTERNALS__: {transformCallback: () => 1, unregisterCallback: () => {}, invoke: async (command: string, args: {path?: string}) => {
        if (command === 'plugin:event|listen') return 1;
        if (command === 'select_input') return {id: 'selected', kind: 'directory', name: 'MRI dataset', display_path: '/research/' + 'long-study-directory/'.repeat(5) + 'MRI dataset'};
        if (command === 'workspace') return '/workspace/' + 'long-directory-name/'.repeat(8);
        if (command === 'current_project') return {projectPath: '/projects/Study.dicomqc', output: '/workspace/' + 'long-directory-name/'.repeat(8), name: 'Study', project: {mode: 'scan', inputs: {}, options: {uid_checks: false, vendor_summary: false, multiqc: false, threads: 4}}, missing: []};
        if (command === 'read_report') return '<h1>Audit report</h1>';
        if (command === 'api_request') {
          if (args.path === '/api/v1/capabilities') return {default_threads: 4, max_threads: 8, max_concurrent_jobs: 1,
            large_demo: {default_files: 10000, min_files: 1000, max_files: 100000, step_files: 1000}};
          return args.path?.includes('/results') ? {total_findings: 13, affected_files: 9, groups: [
            {rule: 'privacy.direct_phi.PatientBirthDate', keyword: 'PatientBirthDate', severity: 'error', files: 8},
            {rule: 'privacy.direct_phi.PatientAddress', keyword: 'PatientAddress', severity: 'error', files: 1},
            {rule: 'privacy.private_tags.present', severity: 'warning', files: 4},
          ], findings: [{
            rule_id: 'privacy', severity: 'error', message: 'Identifier requires review', recommendation: 'Review metadata',
            path: 'nested/'.repeat(30) + 'file.dcm', keyword: 'PatientName',
          }]} : [job, ...['uid', 'policy', 'vendor', 'compare'].map(example => ({...job, id: example, mode: 'demo', example}))];
        }
        return null;
      }}});
    }, {theme});
    await page.route('https://dicomqc.test/**', async route => {
      const pathname = new URL(route.request().url()).pathname;
      const file = resolve('dist', pathname === '/' ? 'index.html' : pathname.slice(1));
      await route.fulfill({body: await readFile(file), contentType: file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.png') ? 'image/png' : 'text/html'});
    });
    await page.goto('https://dicomqc.test/');
    await expect(page.getByText('● Local engine ready')).toBeVisible();
    expect(await page.locator('.titlebar img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    async function checkLayout(name: string) {
      const alignment = await page.locator('.history-heading').evaluate(row => {
        const center = (selector: string) => {
          const box = row.querySelector(selector)!.getBoundingClientRect();
          return box.top + box.height / 2;
        };
        return Math.abs(center('.tree-heading span') - center('.delete-runs svg'));
      });
      expect(alignment).toBeLessThan(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const overflow = await page.locator('button:not(.scenario-option):not(.run-log-toggle), select, .selections li, .finding').evaluateAll(nodes => nodes
        .filter(node => (node as HTMLElement).offsetWidth > 0 && node.scrollWidth > node.clientWidth + 2)
        .map(node => node.textContent));
      expect(overflow).toEqual([]);
      expect(await page.locator('.run-list button').evaluateAll(rows => rows.every(row => [...row.children].every(child => child.getBoundingClientRect().bottom <= row.getBoundingClientRect().bottom + 2)))).toBe(true);
      await page.screenshot({path: testInfo.outputPath(`${name}.png`), fullPage: true});
    }
    await page.getByRole('button', {name: 'More examples'}).click();
    await expect(page.getByLabel('Large cohort files')).toHaveCount(0);
    await page.getByRole('button', {name: 'Large privacy audit'}).click();
    await expect(page.getByLabel('Large cohort files')).toBeVisible();
    expect(await page.locator('.large-cohort-settings').evaluate(row =>
      row.getBoundingClientRect().right >= row.querySelector('button')!.getBoundingClientRect().right)).toBe(true);
    await checkLayout('large-example');
    await page.getByRole('button', {name: 'More examples'}).click();
    await page.getByRole('button', {name: 'Choose DICOM folder', exact: true}).click();
    await expect(page.getByRole('button', {name: 'Remove MRI dataset'})).toBeVisible();
    await checkLayout('scan');
    await page.getByText('Advanced setup', {exact: true}).click();
    await expect(page.getByRole('button', {name: 'New policy', exact: true})).toBeVisible();
    await expect(page.getByText('Choose output folder', {exact: true})).toHaveCount(0);
    await checkLayout('advanced-setup');
    await page.getByRole('button', {name: /^Dataset comparison Check/}).click(); await checkLayout('compare');
    await page.getByRole('button', {name: /^Runs/}).click();
    await page.locator('.run-select').filter({hasText: /^Privacy audit/}).click();
    await page.getByRole('tab', {name: 'Log', exact: true}).click(); await checkLayout('run-log');
    await page.getByRole('tab', {name: 'Findings', exact: true}).click();
    await expect(page.getByText('Possible identifier: patient birth date')).toBeVisible();
    await checkLayout('issues');
    await page.getByText('Possible identifier: patient birth date').click();
    await expect(page.getByText('Identifier requires review')).toBeVisible();
    await checkLayout('findings');
    await page.getByRole('tab', {name: 'Reports', exact: true}).click();
    await expect(page.getByTitle('Audit report preview')).toHaveAttribute('sandbox', ''); await checkLayout('report');
    await page.getByRole('button', {name: 'Settings', exact: true}).click(); await checkLayout('settings');
    expect(errors).toEqual([]);
  });
}
