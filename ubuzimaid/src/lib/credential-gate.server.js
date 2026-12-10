// Professional verification gate. A facility membership says where someone
// works; a verified credential says whether they may practise clinically.
// Records created before verification existed (no credential row) keep the
// access they already had, so nobody is locked out of care by this upgrade.
export async function credentialGate(base44, userId, facilityId) {
  let rows = [];
  try {
    rows = await base44.asServiceRole.entities.ProfessionalCredential.filter({ user_id: userId });
  } catch {
    return { status: "legacy", credential: null };
  }

  const relevant = rows.filter(
    (row) => !row.facility_id || !facilityId || row.facility_id === facilityId
  );
  if (relevant.length === 0) return { status: "legacy", credential: null };

  const suspended = relevant.find((row) => row.status === "suspended");
  if (suspended) return { status: "suspended", credential: suspended };

  const verified = relevant.find((row) => row.status === "verified");
  if (verified) return { status: "verified", credential: verified };

  const pending = relevant.find((row) => row.status === "pending");
  if (pending) return { status: "pending", credential: pending };

  return { status: "rejected", credential: relevant[0] };
}