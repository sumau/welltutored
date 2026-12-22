import assert from "node:assert/strict";
import test from "node:test";
import {
  isPublishableProfile,
  isPublishableResource,
} from "../../src/domain/workspace-validation";

const validResource = {
  title: "How to plan an English essay",
  subject: "English Literature",
  level: "A-level",
  type: "Guide",
  excerpt: "A practical guide to building a clear and confident essay plan.",
  body: "Start by identifying the question, then choose the evidence that best supports your interpretation.",
  sections: [
    {
      id: "question",
      heading: "Start with the question",
      body: "Underline the key terms and explain what the question is really asking.",
    },
  ],
};

const validProfile = {
  firstName: "Maya",
  lastName: "Shah",
  initials: "MS",
  subjects: ["English"],
  profileSummary: "A thoughtful tutor who makes complex ideas feel manageable.",
  university: "University of Cambridge",
  qualification: "First-class BA (Hons), English",
  teachingIntro:
    "Sessions are built around conversation, careful questions, and practical next steps that students can use straight away.",
  teachingPoints: [
    { title: "Start with why", body: "Begin with the idea that interests you and build from there." },
    { title: "Make it yours", body: "Develop language that sounds natural and confident in your own voice." },
    { title: "Edit kindly", body: "Use specific feedback to make one useful improvement at a time." },
  ],
  experience: "Sep 2018 – Mar 2024 | Maths teacher, Example School",
  education: "Sep 2014 – Jun 2017 | BA Mathematics, University of Oxford",
  availability: "Weekday evenings after 4pm",
  tint: "#D98F7F",
};

test("accepts a complete resource for publishing", () => {
  assert.equal(isPublishableResource(validResource), true);
});

test("rejects an incomplete resource for publishing", () => {
  assert.equal(
    isPublishableResource({ ...validResource, body: "Too short" }),
    false,
  );
});

test("accepts a complete tutor profile for publishing", () => {
  assert.equal(isPublishableProfile(validProfile), true);
});

test("accepts a profile with no teaching points, or with some left blank", () => {
  assert.equal(isPublishableProfile({ ...validProfile, teachingPoints: [] }), true);
  assert.equal(
    isPublishableProfile({
      ...validProfile,
      teachingPoints: [validProfile.teachingPoints[0], { title: " ", body: "" }],
    }),
    true,
  );
});

test("rejects a half-written teaching point, or more than three", () => {
  assert.equal(
    isPublishableProfile({
      ...validProfile,
      teachingPoints: [{ title: "Clarity", body: "" }],
    }),
    false,
  );
  assert.equal(
    isPublishableProfile({
      ...validProfile,
      teachingPoints: [...validProfile.teachingPoints, validProfile.teachingPoints[0]],
    }),
    false,
  );
});

test("a profile needs one to three different subjects from the list", () => {
  const publishable = (subjects: string[]) => isPublishableProfile({ ...validProfile, subjects });
  assert.equal(publishable(["Science", "Biology", "Arabic"]), true);
  assert.equal(publishable([]), false);
  assert.equal(publishable(["Science", "Biology", "Arabic", "Maths"]), false);
  assert.equal(publishable(["Maths", "Maths"]), false);
  assert.equal(publishable(["English Literature"]), false);
});

test("accepts a profile without experience or education", () => {
  assert.equal(
    isPublishableProfile({ ...validProfile, experience: "", education: "" }),
    true,
  );
});

test("rejects experience or education longer than 4,000 characters", () => {
  assert.equal(
    isPublishableProfile({ ...validProfile, experience: "a".repeat(4001) }),
    false,
  );
  assert.equal(
    isPublishableProfile({ ...validProfile, education: "a".repeat(4001) }),
    false,
  );
});

test("accepts a profile without availability", () => {
  assert.equal(isPublishableProfile({ ...validProfile, availability: "" }), true);
});

test("rejects availability longer than 120 characters", () => {
  assert.equal(
    isPublishableProfile({ ...validProfile, availability: "a".repeat(121) }),
    false,
  );
});
