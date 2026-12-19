import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateContractRenewalV2 } from '../lib/v2-domain-ops.js';

test('evaluateContractRenewalV2 flags escalation cap breach and calculates notice deadline', () => {
  const res = evaluateContractRenewalV2(
    {
      contractId: 'CTR-9',
      expiryDate: '2026-09-30',
      noticeDays: 30,
      currentAnnualFeeText: '100,000.00',
      proposedAnnualFeeText: '108,000.00',
    },
    {
      snapshotId: 'ren-2026',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
      maxEscalationBps: 500,
      defaultNoticeDays: 30,
    },
    '2026-08-01',
  );
  assert.equal(res.schemaVersion, 'DomainResult/v1');
  assert.equal(res.data.noticeDeadline, '2026-08-31');
  assert.equal(res.data.escalationBps, 800);
  assert.equal(res.data.exceedsCap, true);
  assert.equal(res.data.deltaFormatted, '8000.00');
});
