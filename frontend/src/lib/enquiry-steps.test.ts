import assert from "node:assert/strict";
import test from "node:test";
import { enquiryReassurance } from "./enquiry-steps";

test("the line under /enquire's title names the tutor once she is chosen", () => {
  assert.equal(enquiryReassurance(), "No account needed. The tutor reads every enquiry and replies herself.");
  assert.equal(enquiryReassurance("Maya"), "No account needed. Maya reads every enquiry and replies herself.");
});

test("for a booking it says she will confirm the place", () => {
  assert.equal(enquiryReassurance("Maya", true), "No account needed. Maya will email you to confirm your place.");
});
