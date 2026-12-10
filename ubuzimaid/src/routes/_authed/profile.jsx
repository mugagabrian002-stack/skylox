import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { createMyCardQr, getMyDashboard } from "@/lib/server-fns";
import { createMyHealthProfileSafe, updateMyHealthProfileSafe } from "@/lib/profile-server-fns";
import { humanizeError } from "@/lib/error-message";
import PageHeader from "@/components/app/PageHeader";
import ProfileForm from "@/components/health/ProfileForm";
import ProfileSaved from "@/components/health/ProfileSaved";

export const Route = createFileRoute("/_authed/profile")({
  head: () => ({ meta: [{ title: "My profile · Ubuzima ID" }] }),
  component: ProfilePage
});

function ProfilePage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const result = await getMyDashboard();
      if (cancelled) return;
      setProfile(result.profile);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const handleSubmit = async (values) => {
    setSaving(true);
    try {
      const result = profile
        ? await updateMyHealthProfileSafe({ data: values })
        : await createMyHealthProfileSafe({ data: values });

      if (result.status === "ok" || result.status === "exists") {
        setProfile(result.profile);
        // The unique QR is created from the saved record, so it exists the
        // moment the form is submitted.
        let scanUrl = "";
        try {
          const qr = await createMyCardQr();
          if (qr.status === "ok") scanUrl = `${window.location.origin}/e/${qr.token}`;
        } catch {
          // The record is saved either way; the code can be generated again.
        }
        setSaved({ profile: result.profile, scanUrl });
      } else if (result.status === "invalid") {
        const first = Object.values(result.errors ?? {})[0];
        throw new Error(first || t("profile.fixErrors"));
      } else {
        throw new Error(t("profile.saveFailed"));
      }
      toast.success(t("profile.saved"));
    } catch (error) {
      toast.error(humanizeError(error, t("profile.saveFailed")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader title={t("profile.title")} subtitle={t("profile.subtitle")} />
      {loading ? (
        <div className="space-y-4">
          <div className="h-56 animate-pulse rounded-2xl bg-muted" />
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        </div>
      ) : saved ? (
        <ProfileSaved
          profile={saved.profile}
          scanUrl={saved.scanUrl}
          onEdit={() => setSaved(null)}
        />
      ) : (
        <ProfileForm initial={profile} saving={saving} onSubmit={handleSubmit} />
      )}
    </div>
  );
}