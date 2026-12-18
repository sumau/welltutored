# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Parents and students, equally.** A parent choosing a tutor for their
  daughter and a female secondary or A-level student looking for help both
  read the public site, often together. Copy and design must work for either
  reader without talking down to the student or past the parent.
- **Tutors** maintain their own profile, the ways to learn they offer,
  their dated Classes and the Resources they write, and read their Enquiries,
  in the private Workspace.
- **The Owner** manages every Tutor profile and approves Workspace Accounts.

## Product Purpose

Well Tutored helps families find women tutors and learn with them in the way
that suits them. Each Tutor ticks the ways to learn she offers, from six online
ones described once for the whole site:

- **One-to-one** and **pair** lessons, arranged through an Enquiry to the
  named Tutor, who replies herself.
- **Topic blocks** (a short run of group lessons on one topic), **workshops**,
  **walking-talking mocks** (the Tutor works through an exam paper live while
  students follow along) and **revision courses**, run as dated Classes.

Success is a visitor finding a Tutor and a way to learn that fit, then
sending an Enquiry, whether about lessons or for a place on a Class. The
Enquiry is the main thing a visitor does.

## Positioning

- Every Tutor is a woman, and the students are young women. The Tutors are
  role models as well as teachers.
- A small, hand-picked group of named Tutors (up to about 15), not an open
  marketplace. The Owner chooses every Tutor. It may grow, but not to the
  point of needing search, filters or ratings.
- Each Tutor decides which ways to learn she offers, and can add a short note in her
  own words to each; no two profiles need offer the same menu.
- Each Tutor has deep expertise in her subject, shown through her university
  background and qualification.
- The chosen Tutor reads each Enquiry and replies herself. There is no instant
  booking: asking for a place on a Class is an Enquiry too, and the Tutor
  confirms the place and arranges any payment with the family herself.

## Operating Context

- Lessons are online, as visitors expect, so students can be anywhere, in
  the UK or abroad; the copy needn't say either. The Public Origin is
  welltutored.co.uk.
- Classes run on an external video service chosen by the Tutor. Well
  Tutored shows the Class; it does not host or stream video.
- Visitor flows: Home → Tutor profile → Enquiry, and What's on or a Tutor
  profile → Class → Book a place, which is an Enquiry naming the Class. No
  account is needed.
- Tutors and the Owner sign in to the Workspace (Clerk) to edit profiles,
  Services, Classes, Resources and Enquiries.

## Capabilities and Constraints

- Terminology follows the repo's `GLOSSARY.md`: Tutor, Directory, Resource,
  Enquiry, Way to learn, Service, Class, Intake (`accepting` / `limited` / `full`),
  Availability, Workspace, Owner. Avoid the words it lists under each term.
  Public copy says "ways to learn", not "services".
- A `full` Tutor cannot receive Enquiries, so her Classes show but can't be
  booked.
- No visitor accounts, sign-in or on-site payment.
- Services and Classes are hidden from visitors while a feature switch is
  off.
- Resources are hidden from visitors while a feature switch is off.
- Tutor profile edits are held as a draft until published, so editing never
  changes what visitors see.

## Evidence on Hand

- Real Tutor profiles: name, subject, university, qualification, summary,
  Experience, Education, Availability, Intake.
- Logo and favicon: `frontend/public/logo.svg`, `frontend/public/favicon.svg`.
- None of these exist, so they must not be invented: testimonials, reviews,
  student results, exam-grade statistics, numbers of students, press, and
  place counts on Classes. Service and Class prices are the Tutor's own, set
  by her in the Workspace, and are shown as they are. Until Services and
  Classes are public, the profile's single rate stays labelled illustrative;
  at launch her one-to-one price replaces it.

## Product Principles

1. The Tutors are the product. Lead with the named women and what they know,
   not with generic tutoring promises.
2. Personal, not a platform. A small group and a human reply, never the scale
   or automation of a marketplace.
3. Speak to the parent and the student at once.
4. Claim only what is true. With no testimonials or results to show, trust
   comes from the Tutors' real backgrounds and plain, honest copy.
