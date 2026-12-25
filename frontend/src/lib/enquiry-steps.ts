// The three steps of an enquiry, shown on Home. /enquire leaves them out: its
// form says the same, and one line under the title says what happens next.
export type EnquiryStep = { title: string; text: string };

export function enquirySteps(): EnquiryStep[] {
  return [
    {
      title: "Choose a tutor",
      text: "Pick from the list above. Her profile shows how she teaches.",
    },
    {
      title: "Tell us about the student",
      text: "Then send the enquiry. You don't need an account.",
    },
    {
      title: "The tutor replies",
      text: "She reads every enquiry and replies herself.",
    },
  ];
}

// /enquire's line under the title, in parts so the page can make her name a
// link to her profile. It names the tutor once she is chosen, and for a
// booking says the place isn't held until she confirms it.
export function enquiryReassurance(firstName?: string, booking = false) {
  return {
    lead: "No account needed.",
    who: firstName ?? "The tutor",
    rest: booking
      ? "will email you to confirm your place."
      : "reads every enquiry and replies herself.",
  };
}
