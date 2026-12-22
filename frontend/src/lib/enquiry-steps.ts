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

// /enquire's line under the title. It names the tutor once she is chosen, and
// for a booking says the place isn't held until she confirms it.
export function enquiryReassurance(firstName?: string, booking = false) {
  const who = firstName ?? "The tutor";
  return booking
    ? `No account needed. ${who} will email you to confirm your place.`
    : `No account needed. ${who} reads every enquiry and replies herself.`;
}
