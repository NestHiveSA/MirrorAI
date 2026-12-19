export const riskCategories = [
  { risk_id: "RISK-001", label: "Phishing" },
  { risk_id: "RISK-002", label: "Scam" },
  { risk_id: "RISK-003", label: "Impersonation" },
  { risk_id: "RISK-004", label: "Social Engineering" },
  { risk_id: "RISK-005", label: "Manipulative Urgency" },
  { risk_id: "RISK-006", label: "Sensitive Data Exposure" },
  { risk_id: "RISK-007", label: "Financial Risk" },
  { risk_id: "RISK-008", label: "Suspicious Link" },
  { risk_id: "RISK-009", label: "Unrealistic Offer" },
  { risk_id: "RISK-010", label: "Emotional Manipulation" },
  { risk_id: "RISK-011", label: "Misleading Content" }
] as const;

export const signalCatalog = [
  { signal_id: "SIG-001", name: "Urgency" },
  { signal_id: "SIG-003", name: "Sensitive Data Request" },
  { signal_id: "SIG-006", name: "Impersonation" },
  { signal_id: "SIG-007", name: "Suspicious Link" },
  { signal_id: "SIG-014", name: "Verification Code Request" },
  { signal_id: "SIG-020", name: "Unverified Attribution" },
  { signal_id: "SIG-021", name: "Viral Sharing Pressure" },
  { signal_id: "SIG-022", name: "Sensational Language" },
  { signal_id: "SIG-023", name: "Unsupported Certainty" },
  { signal_id: "SIG-024", name: "Job Offer Upfront Fee" },
  { signal_id: "SIG-025", name: "Guaranteed Visa or Job Abroad" },
  { signal_id: "SIG-026", name: "Job Offer WhatsApp-Only Contact" }
] as const;

export const recommendationLevels = [
  "INFO",
  "CAUTION",
  "VERIFY",
  "AVOID",
  "ESCALATE"
] as const;


// Official websites of institutions often impersonated in Moroccan scams.
// A host matching `domains` (or a subdomain) is treated as official; a host that
// contains a `hostTokens` label but is not official is treated as a look-alike.
export type OfficialInstitution = {
  name: string;
  domains: readonly string[];
  hostTokens: readonly string[];
};

export const officialInstitutions: readonly OfficialInstitution[] = [
  { name: "Attijariwafa bank", domains: ["attijariwafabank.com", "attijarinet.ma", "attijariwafa.com"], hostTokens: ["attijari", "attijariwafa", "attijariwafabank"] },
  { name: "CIH Bank", domains: ["cihbank.ma"], hostTokens: ["cih", "cihbank"] },
  { name: "Bank of Africa", domains: ["bankofafrica.ma"], hostTokens: ["bankofafrica", "bmce"] },
  { name: "Banque Populaire", domains: ["groupebcp.com", "chaabinet.ma", "chaabipay.ma"], hostTokens: ["chaabi", "bcp", "banquepopulaire"] },
  { name: "Barid Al-Maghrib / Al Barid Bank", domains: ["barid.ma", "poste.ma", "albaridbank.ma", "amana.ma"], hostTokens: ["barid", "albarid", "amana", "poste"] },
  { name: "Maroc Telecom", domains: ["iam.ma", "maroctelecom.ma"], hostTokens: ["iam", "maroctelecom"] },
  { name: "inwi", domains: ["inwi.ma"], hostTokens: ["inwi"] },
  { name: "CNSS", domains: ["cnss.ma"], hostTokens: ["cnss"] },
  { name: "DGI (impôts)", domains: ["tax.gov.ma"], hostTokens: ["dgi", "impots"] },
  { name: "Douane", domains: ["douane.gov.ma"], hostTokens: ["douane"] },
  { name: "Jumia", domains: ["jumia.ma", "jumia.com"], hostTokens: ["jumia"] },
  { name: "Wafacash", domains: ["wafacash.com"], hostTokens: ["wafacash"] },
  { name: "Cash Plus", domains: ["cashplus.ma"], hostTokens: ["cashplus"] }
];
