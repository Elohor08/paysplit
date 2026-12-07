// true / false when we can tell, null when the status shape is unrecognised.
export function isKycApproved(status) {
  if (!status) return null;
  const v = String(status.status ?? status.kycStatus ?? status.overallStatus ?? status.state ?? "").toLowerCase();
  if (v) return ["approved", "verified", "completed", "complete"].includes(v);
  if (typeof status.approved === "boolean") return status.approved;
  if (typeof status.isApproved === "boolean") return status.isApproved;
  return null;
}
