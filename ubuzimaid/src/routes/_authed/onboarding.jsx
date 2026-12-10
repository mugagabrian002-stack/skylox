import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { getMyDashboard } from "@/lib/server-fns";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";

export const Route = createFileRoute("/_authed/onboarding")({
  head: () => ({ meta: [{ title: "Set up your Ubuzima ID" }] }),
  component: OnboardingPage
});

function OnboardingPage() {
  const [profile, setProfile] = useState(undefined);

  useEffect(() => {
    let cancelled = false;
    getMyDashboard()
      .then((result) => {
        if (!cancelled) setProfile(result.profile ?? null);
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (profile === undefined) {
    return (
      <div className="mx-auto max-w-lg space-y-3">
        <div className="h-1.5 w-full animate-pulse rounded-full bg-muted" />
        <div className="h-8 w-48 animate-pulse rounded-full bg-muted" />
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  return <OnboardingWizard profile={profile} />;
}