import assert from 'node:assert/strict';
import {
  canAccessWorkspace,
  getAllowedAdminScreens,
  getAllowedCompanyScreens,
  getAllowedInfluencerScreens,
  getAllowedSharedScreens,
  getPrimaryWorkspaceForRole,
} from '../src/domain/permissions.ts';

// 1. Primary workspace mapping
assert.equal(getPrimaryWorkspaceForRole('influencer'), 'influencer');
assert.equal(getPrimaryWorkspaceForRole('talent_manager'), 'influencer');
assert.equal(getPrimaryWorkspaceForRole('company_owner'), 'company');
assert.equal(getPrimaryWorkspaceForRole('company_campaign'), 'company');
assert.equal(getPrimaryWorkspaceForRole('company_finance'), 'company');
assert.equal(getPrimaryWorkspaceForRole('admin_support'), 'admin');
assert.equal(getPrimaryWorkspaceForRole('admin_finance'), 'admin');
assert.equal(getPrimaryWorkspaceForRole('admin_super'), 'admin');

// 2. Strict workspace isolation between Creator, Company, and Admin
assert.equal(canAccessWorkspace('influencer', 'influencer'), true);
assert.equal(canAccessWorkspace('influencer', 'company'), false);
assert.equal(canAccessWorkspace('influencer', 'admin'), false);
assert.equal(canAccessWorkspace('influencer', 'shared'), true);

assert.equal(canAccessWorkspace('company_owner', 'company'), true);
assert.equal(canAccessWorkspace('company_owner', 'influencer'), false);
assert.equal(canAccessWorkspace('company_owner', 'admin'), false);

assert.equal(canAccessWorkspace('admin_support', 'admin'), true);
assert.equal(canAccessWorkspace('admin_support', 'company'), false);
assert.equal(canAccessWorkspace('admin_support', 'influencer'), false);

// 3. Creator vs Talent Manager granular permissions
const infScreens = getAllowedInfluencerScreens('influencer');
assert.ok(infScreens.includes('earnings') && infScreens.includes('payout_account'));
const tmScreens = getAllowedInfluencerScreens('talent_manager');
assert.ok(!tmScreens.includes('earnings') && !tmScreens.includes('payout_account'));
assert.ok(tmScreens.includes('requests') && tmScreens.includes('calendar'));
assert.deepEqual(getAllowedInfluencerScreens('company_owner'), []);

// 4. Company Owner vs Campaign vs Finance granular permissions
assert.equal(getAllowedCompanyScreens('company_owner').length, 10);
const campScreens = getAllowedCompanyScreens('company_campaign');
assert.ok(campScreens.includes('search') && campScreens.includes('draft_review'));
assert.ok(!campScreens.includes('checkout') && !campScreens.includes('invoices') && !campScreens.includes('team'));
const finScreens = getAllowedCompanyScreens('company_finance');
assert.ok(finScreens.includes('checkout') && finScreens.includes('invoices'));
assert.ok(!finScreens.includes('search') && !finScreens.includes('calendar_brief') && !finScreens.includes('team'));
assert.deepEqual(getAllowedCompanyScreens('influencer'), []);

// 5. Admin Support vs Admin Finance segregation
const supScreens = getAllowedAdminScreens('admin_support');
assert.ok(supScreens.includes('verification') && supScreens.includes('disputes'));
assert.ok(!supScreens.includes('finance') && !supScreens.includes('commissions'));
const admFinScreens = getAllowedAdminScreens('admin_finance');
assert.ok(admFinScreens.includes('finance') && admFinScreens.includes('ledger'));
assert.ok(!admFinScreens.includes('disputes') && !admFinScreens.includes('verification'));

// 6. Shared screens exclude pre-login auth & role_picker
const shared = getAllowedSharedScreens('influencer');
assert.deepEqual(shared, ['chat', 'notifications', 'settings', 'delete_account']);

console.log('ALL_PERMISSION_TESTS_PASSED');
