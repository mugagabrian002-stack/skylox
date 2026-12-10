// Shared labels for the clinical record screens. Kept in one place so the
// timeline, the form and the patient view never disagree about a name.
export const KIND_LABELS = {
  encounter: "Encounter",
  observation: "Observation",
  lab_result: "Lab result",
  diagnostic_report: "Report",
  medication: "Medication",
  allergy: "Allergy",
  condition: "Diagnosis",
  procedure: "Procedure",
  note: "Note"
};

export const STATUS_LABELS = {
  draft: "Draft",
  pending: "Awaiting signature",
  verified: "Verified",
  amended: "Amended",
  entered_in_error: "Entered in error"
};

export const STATUS_STYLES = {
  draft: "bg-muted text-muted-foreground",
  pending: "bg-chart-3/15 text-foreground",
  verified: "bg-success/10 text-success",
  amended: "bg-muted text-muted-foreground",
  entered_in_error: "bg-destructive/10 text-destructive"
};

export const BASIS_LABELS = {
  care_relationship: "Care relationship",
  break_glass: "Emergency access",
  administration: "Administration oversight"
};

export const DENIAL_COPY = {
  no_membership: {
    title: "No clinical membership",
    body: "Your account is not attached to a participating facility. Ask your hospital administrator for an invitation."
  },
  membership_pending: {
    title: "Membership awaiting approval",
    body: "Your facility has not approved your membership yet, so patient records stay closed."
  },
  membership_rejected: {
    title: "Membership not approved",
    body: "This facility did not approve your staff request. Speak to your hospital administrator."
  },
  credential_pending: {
    title: "Professional verification pending",
    body: "Your licence is being checked. Until a national administrator verifies it, you cannot open patient records."
  },
  credential_suspended: {
    title: "Credential suspended",
    body: "Your professional credential is suspended, so clinical access is closed. Contact the national administrator."
  },
  credential_rejected: {
    title: "Credential not verified",
    body: "Your professional credential could not be verified, so clinical access is closed."
  },
  restricted: {
    title: "The patient restricted this record",
    body: "This patient has limited clinical sharing. Open the record only in a genuine emergency, with a reason, which alerts the privacy administrators."
  },
  not_found: { title: "Record not found", body: "That patient record does not exist." }
};