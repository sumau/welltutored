# Data model

For whoever is adding or changing a field: how the tables relate, where each
value comes from, and when visitors see a change. The tables and columns
themselves are defined in `backend/src/models`.

## How the tables relate

```mermaid
erDiagram
  tutors ||--o| tutor_profile_drafts : "unpublished edits"
  tutors ||--o{ services : "offers"
  tutors ||--o{ resources : "writes"
  tutors ||--o{ enquiries : "receives"
  tutors |o--o| workspace_accounts : "signs in as"
```

An Enquiry is linked to its Tutor but not to a Service: which Service it is
about shows only in its text.

## Where values come from

Most values are typed in and stored on their own record. These come from
another one:

| Value | Set on | How it gets there |
| --- | --- | --- |
| A Tutor's [Intake](../GLOSSARY.md#the-public-site) | Each of her Services | Worked out on every read and never stored: the most open Intake among her Services that can still be booked, or `full` when there are none. `deriveTutorIntake` in `backend/src/domain/services.ts` holds the rule. |
| An Enquiry's subject and level | The Service it is about, or the Tutor when no Service is chosen | Copied as text when the Enquiry is sent, so later edits don't change it. |

## When visitors see a change

Nothing of a Tutor's is public unless her profile is published. While it is,
each kind of record goes live in its own way:

| Record | Where an edit is saved | When it goes live |
| --- | --- | --- |
| [Tutor](../GLOSSARY.md#the-public-site) profile | `tutor_profile_drafts` | When the draft is published, as a whole. Until then visitors see the last published profile. Discarding the draft keeps that profile. |
| [Service](../GLOSSARY.md#the-public-site) | `services` | As soon as it is saved. It has no draft or status. The Tutor's Intake changes with it. |
| [Resource](../GLOSSARY.md#the-public-site) | `resources` | When its status is `published`. Editing a published resource changes the public one in place; setting it back to `draft` hides it while it is revised. It never has a private draft beside a live version. |

Publishing a profile or resource checks that the whole of it is complete before
changing its status. An archived Tutor must be restored before her profile can
be edited.

Resources are also hidden from all visitors while a feature switch is off
([architecture.md](architecture.md#public-website)).
