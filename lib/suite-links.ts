// Suite links — the other KRRT products this installation can reach.
//
// Ownership is inferred from configuration: a product's public URL is set
// (NEXT_PUBLIC_*_URL) exactly when the customer owns and connected it. When
// purchasing/licensing arrives, replace the body of getSuiteLinks with a
// licensing lookup — the sidebar reads entitlements through this one module.
//
// Client-safe: each NEXT_PUBLIC_* variable is referenced statically so
// Next.js inlines the value at build time.

export type SuiteProductKey = 'ehs' | 'loto' | 'contractor';

export type SuiteLinkStatus = 'active' | 'not-licensed';

export interface SuiteLink {
  key: SuiteProductKey;
  name: string;
  description: string;
  status: SuiteLinkStatus;
  /** Base URL to open the product. Empty until the product is licensed/connected. */
  url: string;
  /** OpsE&HSPro drives the suite (branding, licensing, cross-app agents). */
  master?: boolean;
}

export function getSuiteLinks(): SuiteLink[] {
  const ehsUrl = process.env.NEXT_PUBLIC_OPS_EHS_URL || '';
  const lotoUrl = process.env.NEXT_PUBLIC_OPS_LOTO_URL || '';
  const contractorUrl = process.env.NEXT_PUBLIC_CONTRACTOR_PRO_URL || '';

  return [
    {
      key: 'ehs',
      name: 'OpsE&HSPro',
      description: 'Environment, health & safety management.',
      status: ehsUrl ? 'active' as const : 'not-licensed' as const,
      url: ehsUrl,
      master: true,
    },
    {
      key: 'loto',
      name: 'OpsLockOutPro',
      description: 'Lockout/tagout energy isolation procedures.',
      status: lotoUrl ? 'active' as const : 'not-licensed' as const,
      url: lotoUrl,
    },
    {
      key: 'contractor',
      name: 'ContractorManagementPro',
      description: 'Contractor onboarding, induction and compliance.',
      status: contractorUrl ? 'active' as const : 'not-licensed' as const,
      url: contractorUrl,
    },
  ];
}

/** Where "Get" badges send the user to learn about unlicensed products. */
export const SUITE_STORE_URL =
  `${process.env.NEXT_PUBLIC_OPS_EHS_URL || 'https://ops-ehs-pro.vercel.app'}/#products`;
