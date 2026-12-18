# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Parents and students, equally.** A parent choosing a tutor for their
  daughter and a female secondary or A-level student looking for help both
  read the public site, often together. Copy and design must work for either
  reader without talking down to the student or past the parent.
- **Tutors** maintain their own profile, the Session Types they offer, their
  dated Sessions and the Resources they write, and read their Enquiries and
  Bookings, in the private Workspace.
- **Visitor accounts.** A parent or student signs up for an account to book a
  place on a dated Session and to see her bookings and join links in one
  place. Browsing and sending an Enquiry still need no account.
- **The Owner** manages every Tutor profile and approves Workspace Accounts.

## Product Purpose

Well Tutored is a marketplace of hand-picked women Tutors, each offering the
kinds of online session she chooses:

- **One-to-one** and **pair** sessions, arranged through an Enquiry to the
  named Tutor, who replies herself.
- **Group** sessions and **walking-talking mocks** (the Tutor works through an
  exam paper live while students watch in real time), run as dated Sessions
  with a set number of places that a signed-in visitor books.

Success is a visitor finding a Tutor and a kind of session that fit, then
sending an Enquiry or booking a place.

## Positioning

- Every Tutor is a woman, and the students are young women. The Tutors are
  role models as well as teachers.
- A small, hand-picked group of named Tutors (up to about 15), not an open
  marketplace. The Owner chooses every Tutor. It may grow, but not to the
  point of needing search, filters or ratings.
- Each Tutor decides which Session Types she offers; no two profiles need
  offer the same menu.
- Each Tutor has deep expertise in her subject, shown through her university
  background and qualification.
- The chosen Tutor reads each Enquiry and replies herself. Only dated group
  Sessions and mocks can be booked directly, and booking is free: it reserves
  a place, and any payment happens between the family and the Tutor outside
  the site.

## Operating Context

- Lessons are online, as visitors expect, so students can be anywhere, in
  the UK or abroad; the copy needn't say either. The Public Origin is
  welltutored.co.uk.
- Sessions run on an external video service (Zoom, Meet or Teams) chosen by
  the Tutor. Well Tutored shows the Session and gives booked visitors the
  link; it does not host or stream video.
- Visitor flows: Home → Tutor profile → Enquiry (no account), and Home or
  Tutor profile → dated Session → sign in or sign up → Booking.
- Tutors and the Owner sign in to the Workspace (Clerk) to edit profiles,
  Session Types, Sessions, Resources and Enquiries.

## Capabilities and Constraints

- Terminology follows the repo's `GLOSSARY.md`: Tutor, Directory, Resource,
  Enquiry, Intake (`accepting` / `limited` / `full`), Availability, Workspace,
  Owner. Avoid the words it lists under each term.
- A `full` Tutor cannot receive Enquiries.
- Proposed terms, not yet in `GLOSSARY.md`: **Session Type** (one-to-one,
  pair, group, walking-talking mock, as offered by a Tutor), **Session** (a
  dated group session or mock with a number of places), **Booking** (a
  visitor's reserved place on a Session), **Visitor Account**.
- No on-site payment. Booking is free.
- Undecided: whether a parent's account can book for her daughter, or each
  student holds her own; cancellation and waiting lists; whether a mock is
  recorded for later; whether a `full` Intake also closes Sessions; reminders
  by email.
- Resources are hidden from visitors while a feature switch is off.
- Tutor profile edits are held as a draft until published, so editing never
  changes what visitors see.

## Evidence on Hand

- Real Tutor profiles: name, subject, university, qualification, summary,
  Experience, Education, Availability, Intake.
- Logo and favicon: `frontend/public/logo.svg`, `frontend/public/favicon.svg`.
- None of these exist, so they must not be invented: testimonials, reviews,
  student results, exam-grade statistics, numbers of students, press. Rates
  on profiles are labelled illustrative, so don't present a confirmed price.

## Product Principles

1. The Tutors are the product. Lead with the named women and what they know,
   not with generic tutoring promises.
2. Personal, even as a marketplace. A small, chosen group and a human reply
   to every Enquiry. Booking a place on a Session is self-serve, but it should
   feel like joining a named woman's class, not buying a ticket from a
   platform.
3. Speak to the parent and the student at once.
4. Claim only what is true. With no testimonials or results to show, trust
   comes from the Tutors' real backgrounds and plain, honest copy.
