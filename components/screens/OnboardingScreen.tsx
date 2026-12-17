"use client";

import { OnboardingForm } from "@/components/OnboardingForm";
import { FictionalNote, NextLink, PageIntro, Panel } from "@/components/ui";
import { nextOf } from "@/lib/nav";

export function OnboardingScreen() {
  const next = nextOf("/onboarding")!;
  return (
    <div>
      <PageIntro
        section="Onboarding check"
        headline="Know a new customer's climate data quality before the first loan is booked."
        lead="Six questions give a climate data score, a provisional PCAF score and the next step. Adding the customer sends it to the approvals queue; once approved it joins the financing book."
      />
      <Panel>
        <OnboardingForm />
      </Panel>
      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
    </div>
  );
}
