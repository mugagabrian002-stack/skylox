// What a phone camera may see after scanning a card. Kept in one pure function
// so the consent rules can be tested without a database or a session.
function toText(value) {
  return Array.isArray(value) ? value.join(", ") : String(value ?? "");
}

export function buildEmergencyPayload(profile) {
  const location = profile.share_location
    ? [
        profile.province_name,
        profile.district_name,
        profile.sector_name,
        profile.cell_name,
        profile.village_name
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  return {
    status: "ok",
    profile: {
      full_name: profile.full_name,
      health_id: profile.health_id,
      // A blood group is worth acting on only once a facility confirmed it.
      blood_group: profile.blood_group_verified ? profile.blood_group : "",
      blood_group_verified: Boolean(profile.blood_group_verified),
      allergies_status: profile.allergies_status,
      allergies: profile.allergies_status === "known" ? toText(profile.allergies) : "",
      alerts: profile.alerts_enabled ? toText(profile.conditions) : "",
      medications: toText(profile.medications),
      // Every contact the patient entered, in the order they entered them.
      emergency_contacts: (Array.isArray(profile.emergency_contacts)
        ? profile.emergency_contacts
        : []
      ).map((contact) => ({
        name: contact?.name ?? "",
        relationship: contact?.relationship ?? "",
        phone: contact?.phone ?? ""
      })),
      location,
      verified: Boolean(profile.verified),
      verified_by: profile.verified_by ?? "",
      verified_at: profile.verified_at ?? "",
      updated_at: profile.updated_at ?? ""
    }
  };
}