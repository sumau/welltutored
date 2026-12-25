# Data model

For whoever is adding or changing a field: how the tables relate, what is in
code rather than the database, where each value comes from, and when visitors
see a change. The tables and columns themselves are defined in
`backend/app/models.py`.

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

## What lives in code and what in the database

What a Tutor or visitor enters is in the database, and needs no code change.
What is the same for the whole site is in code, and changes with a pull request
and a [Deploy](../GLOSSARY.md#delivery). The main examples:

| In code | Where | What the database holds |
| --- | --- | --- |
| [Ways to learn](../GLOSSARY.md#the-public-site), with their labels and descriptions | `backend/app/domain/services.py`, and their wording in `backend/app/domain/ways_to_learn.py` | Each Service's choice, as an enum |
| [Subjects](../GLOSSARY.md#the-public-site) | `backend/app/domain/subjects.py`; their icons are in `frontend/src/lib/subject-icons.ts` | Each Tutor's one to three and each Service's one, as text |
| How each Intake is worded and coloured | `frontend/src/lib/intake.ts` | Each Service's Intake, as an enum |
| The colours a Tutor can choose for her cards | `backend/app/domain/tutors.py`; their names are in `frontend/src/lib/tutor-accents.ts` | Each Tutor's choice, as text |
| The types of Resource | `backend/app/domain/resources.py`; their icons are in `frontend/src/lib/resource-types.ts` | Each Resource's type, as text |
| Whether visitors see Resources | `frontend/src/lib/features.ts` | Nothing |

Where the database holds an enum, adding a choice also needs a migration
([schema-changes.md](schema-changes.md)). Where it holds text, the code alone
decides what is allowed. After changing a list in the backend, regenerate the
frontend's hooks ([api-contract.md](api-contract.md#change-an-endpoint)).
Typecheck, or a test for a subject's icon, then asks for what the frontend adds.

The Tutors, Services and Resources in `backend/scripts/seed.py` are sample content
for development, not the live site's.

## Where values come from

Most values are typed in and stored on their own record. These come from
another one:

| Value | Set on | How it gets there |
| --- | --- | --- |
| A Tutor's [Intake](../GLOSSARY.md#the-public-site) | Each of her Services | Worked out on every read and never stored: the most open Intake among her Services that can still be booked, or `full` when there are none. `tutor_intake` in `backend/app/domain/services.py` holds the rule. |
| A Service's [Subject](../GLOSSARY.md#the-public-site) | The Service, or the Tutor when the Service's is empty | An empty subject means all the subjects on her published profile. They are looked up on every read and never stored on the Service, so publishing new ones changes what it covers. |
| The subject shown on an Enquiry | The Service the visitor chose, or the Tutor if they chose none or it has no subject | The visitor doesn't type it. The form fills it in, such as "GCSE English", and it is saved with the Enquiry. If the Service or Tutor changes later, the Enquiry keeps the old wording. |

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
