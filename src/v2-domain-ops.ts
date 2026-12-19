export interface RenewalPolicySnapshot {
  readonly snapshotId: string;
  readonly effectiveFrom: string;
  readonly effectiveTo: string;
  readonly maxEscalationBps: number;
  readonly defaultNoticeDays: number;
}

export interface ContractRenewalInput {
  readonly contractId: string;
  readonly expiryDate: string;
  readonly noticeDays?: number;
  readonly currentAnnualFeeText: string;
  readonly proposedAnnualFeeText: string;
}

export interface RenewalEvaluation {
  readonly contractId: string;
  readonly noticeDeadline: string;
  readonly daysUntilNoticeDeadline: number;
  readonly escalationBps: number;
  readonly exceedsCap: boolean;
  readonly deltaFormatted: string;
}

export interface DomainResultV1<T> {
  readonly schemaVersion: 'DomainResult/v1';
  readonly domain: 'contract-renewal';
  readonly pinnedSnapshotId: string;
  readonly disclaimer: string;
  readonly data: T;
  readonly warnings: readonly string[];
}

function parseCents(raw: string): bigint {
  const s = raw.trim().replace(/[,_\s¥$]/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(s)) throw new Error(`Invalid fee: ${raw}`);
  const neg = s.startsWith('-');
  const [w, f = ''] = s.replace(/^-/, '').split('.');
  const v = BigInt(w ?? '0') * 100n + BigInt(f.padEnd(2, '0').slice(0, 2));
  return neg ? -v : v;
}

function formatCents(v: bigint): string {
  const neg = v < 0n;
  const abs = neg ? -v : v;
  return `${neg ? '-' : ''}${(abs / 100n).toString()}.${(abs % 100n).toString().padStart(2, '0')}`;
}

function subtractDays(isoDate: string, days: number): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`) - days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function evaluateContractRenewalV2(
  input: ContractRenewalInput,
  snapshot: RenewalPolicySnapshot,
  asOfDate: string,
): DomainResultV1<RenewalEvaluation> {
  const warnings: string[] = [];
  if (asOfDate < snapshot.effectiveFrom || asOfDate > snapshot.effectiveTo) {
    warnings.push(`Policy snapshot ${snapshot.snapshotId} is outside active window.`);
  }
  const noticeDays = input.noticeDays ?? snapshot.defaultNoticeDays;
  const noticeDeadline = subtractDays(input.expiryDate, noticeDays);
  const daysUntilNoticeDeadline = Math.floor(
    (Date.parse(`${noticeDeadline}T00:00:00Z`) - Date.parse(`${asOfDate}T00:00:00Z`)) / 86_400_000,
  );
  const cur = parseCents(input.currentAnnualFeeText);
  const prop = parseCents(input.proposedAnnualFeeText);
  const delta = prop - cur;
  const escalationBps = cur > 0n ? Number((delta * 10000n) / cur) : 0;
  const exceedsCap = escalationBps > snapshot.maxEscalationBps;
  if (daysUntilNoticeDeadline < 0) {
    warnings.push('Auto-renewal notice deadline has already passed.');
  }

  return {
    schemaVersion: 'DomainResult/v1',
    domain: 'contract-renewal',
    pinnedSnapshotId: snapshot.snapshotId,
    disclaimer: 'Contract renewal workflow check only; not formal legal advice.',
    data: {
      contractId: input.contractId,
      noticeDeadline,
      daysUntilNoticeDeadline,
      escalationBps,
      exceedsCap,
      deltaFormatted: formatCents(delta),
    },
    warnings,
  };
}
