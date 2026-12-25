---
name: Well Tutored
description: Women tutors for girls, each on a note card in her own colour.
colors:
  school-indigo: "hsl(247 44% 21%)"
  school-indigo-lift: "hsl(247 44% 42%)"
  page-white: "hsl(0 0% 100%)"
  mist: "hsl(250 22% 95%)"
  hairline: "hsl(248 18% 87%)"
  field-line: "hsl(248 18% 75%)"
  quiet-ink: "hsl(247 12% 40%)"
  error-red: "hsl(3 65% 43%)"
  intake-green: "#5EE08A"
  intake-amber: "#F2A93B"
  full-pale: "#D3D2DB"
  tint-coral: "#D98F7F"
  tint-marigold: "#D8B267"
  tint-lavender: "#B5A1CC"
  tint-teal: "#83B7B0"
  tint-leaf: "#9DBB83"
  tint-blue: "#8EA8CE"
typography:
  display:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(42px, 5.2vw, 72px)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  tutor-name:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(26px, 2.2vw, 30px)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(32px, 4vw, 48px)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  entry-heading:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(26px, 2.6vw, 32px)"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  card-head:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.6
  title:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.35
  subject:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
  small:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  note: "3px"
  field: "10px"
  panel: "20px"
  pill: "9999px"
spacing:
  rule: "28px"
  rule-tutor-card: "26px"
  card-gap: "28px"
  gutter: "24px"
  gutter-wide: "30px"
  card-pad: "20px"
  section: "56px"
  section-wide: "80px"
components:
  button-primary:
    backgroundColor: "{colors.school-indigo}"
    textColor: "{colors.page-white}"
    rounded: "{rounded.pill}"
    padding: "14px 24px"
  button-primary-hover:
    backgroundColor: "{colors.school-indigo-lift}"
  tutor-card:
    backgroundColor: "{colors.tint-blue}"
    textColor: "{colors.school-indigo}"
    rounded: "{rounded.note}"
    padding: "20px 20px 14px"
  paper-note:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.school-indigo}"
    rounded: "{rounded.note}"
    padding: "20px 22px 18px"
  intake-pill-accepting:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.school-indigo}"
    rounded: "{rounded.pill}"
    height: "26px"
    padding: "0 11px"
  intake-pill-limited:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.school-indigo}"
    rounded: "{rounded.pill}"
    height: "26px"
    padding: "0 11px"
  intake-pill-full:
    backgroundColor: "{colors.full-pale}"
    textColor: "{colors.school-indigo}"
    rounded: "{rounded.pill}"
    height: "26px"
    padding: "0 11px"
  input-field:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.school-indigo}"
    rounded: "{rounded.field}"
    padding: "12px 14px"
---

# Design System: Well Tutored

The colours and font above are set on `:root` in `src/index.css`, and the
public site and the Workspace share them. The public headings and page layout
are scoped to `.public-site`. What the Workspace does differently is at the end
of Components.

## Overview

**Creative North Star: "The Named Women, on note cards"**

The tutors are the design. Each one appears as a ruled note card in her own
colour, her name set big and bold above a heavier rule, laid on the page at a
slight angle as if on a desk. The page around her is white and written in one
dark indigo, so the only colour on screen belongs to the women. Well Tutored's
own words sit plainly on the white page, and its forms on a straight white
sheet. There are no photographs of students,
crests or decorative illustration. A visitor remembers each tutor by her
colour, not a brand palette.

The voice is plain and grown-up, for a parent and a teenage girl reading the
same screen. Type is large and tight, cards are nearly square-cornered paper
with faint ruled lines, and buttons and badges are soft pills. The result is friendly without being cute and serious
without being stuffy. Density is low: a few tutors, a few steps, a lot of
white.

The public site rejects four looks: old-school academic (crests, Latin, serif
parchment), pink and "girly" branding, stock photographs of smiling students,
and marketplace UI (search bars, filter panels, star ratings, price-sorted
grids). One subject dropdown is the only filter.

**Key Characteristics:**
- One ink colour, School Indigo, for all text, buttons and the footer.
- Colour comes only from each tutor's own tint, at full strength.
- Large, regular-weight sans headings in a single family; only Tutor names
  are bold.
- Note cards: 3px corners, ruled lines, a soft paper shadow. A tutor's
  tinted card, and her own white notes, rest at a slight tilt; Well
  Tutored's white paper (forms) sits straight.
- Pill-shaped buttons and badges; everything else is flat.
- Low density and generous white space.

## Colors

A white page in one dark ink, lit only by the tutors' own colours.

### Primary
- **School Indigo** (`school-indigo`): all text, headings, the primary button,
  the focus ring, the logo disc and the full-bleed footer, where it becomes the
  background. Hover on solid indigo lifts to **Indigo Lift**
  (`school-indigo-lift`).

### Tertiary: the tutor tints
- **Tutor tints** (20 values in `src/lib/tutor-accents.ts`: Coral, Marigold,
  Lavender, Teal, Leaf, Blue, Rose, Plum, Sage, Slate, Terracotta, Ochre,
  Mauve, Periwinkle, Seafoam, Moss, Orchid, Steel, Berry, Olive). Each tutor
  picks one in the Workspace. All are mid-tone and muted, so School Indigo
  text stays readable on every one. Six are listed in the frontmatter as
  representatives; the file is the source of truth. Blue is the fallback.

### Neutral
- **Page White** (`page-white`): the page, inputs and dialogs.
- **Mist** (`mist`): the faint lavender-grey behind secondary surfaces.
- **Hairline** (`hairline`): borders and dividers.
- **Field Line** (`field-line`): input borders, a step darker than Hairline so
  fields read as fields.
- **Quiet Ink** (`quiet-ink`): supporting copy, step labels, the Workspace
  sign-in link.
- **Error Red** (`error-red`): validation messages and the submit-failure box
  only.

### Status
- **Intake Green** and **Intake Amber**: the small dot inside a "Taking
  students" or "Few spaces left" pill. Never used as fills or text.
- **Full Pale** (`full-pale`): the fill of a "Full for now" pill, the same
  pale indigo the footer's white logo disc fades to on hover (80% white over
  School Indigo).

### Named Rules
**The Colour Belongs to Her Rule.** The only saturated colour on a public page
is a tutor's tint. No brand accent, no gradient, no coloured section
backgrounds that aren't hers.

**The Full Strength Rule.** A tint is used at full strength as a background,
never as a faint wash or a text colour.

**The White Paper Rule.** A white note in Well Tutored's own voice is
straight, never tilted, and never takes a tint: either would read as a
tutor's. A tutor's own words on white (her teaching points, on her tint) rest
at a tilt like her card.

## Typography

**Display Font:** Instrument Sans (with sans-serif)
**Body Font:** Instrument Sans (with sans-serif)

**Character:** one family carries everything. Weight and size do the work: 700
for names and the hero, 600 for section headings and labels, 400 for reading.

### Hierarchy
- **Display** (400, clamp 42–72px, 1.02, -0.025em, `.display-title`): the
  page title on every public page but a profile, which opens on her bold
  name. Home's headline is two lines at every width, broken after "girls" by
  its width (8em), not a `<br>`.
- **Tutor name** (700, clamp 26–30px on her card, wrapping rather than cut short, 1.0, -0.04em; clamp 44–68px
  on her profile): the largest thing on her card.
- **Headline** (400, clamp 32–48px, 1.08, -0.02em, `.heading-section`): the
  heading of each section of a page ("How an enquiry works", "Learning with
  her name", "About her name", "How her name teaches", each page's ending).
- **Entry heading** (500, clamp 26–32px, 1.1, -0.02em, `.heading-entry`):
  an entry within a section: a way on Ways to learn, a month or Past on What's
  on, Past or Experience and Education on a profile, the enquiry receipt.
  These two are the only heading steps below Display.
- **Card head** (500, 22–32px, -0.02em): headings on a card: a Service's
  title and date, "Her name's approach", her teaching points.
- **Lead** (400, 18px, 1.5–1.6, `.page-lead`): a tutor's summary under her
  name on her profile, and the tagline under a Display title, capped at 52rem: its first
  clause semibold, the rest running on after it at 80% ink. On Home, the
  tagline's last clause, "in the way that suits you", links to Ways to learn,
  underlined.
- **Title** (600–700, 19–20px, 1.35): a tutor's subject (19px), step titles
  and the names of the ways nobody offers (20px).
- **Body** (400, 16px, 1.5–1.6): summaries, profile text. Lines capped around
  46em on profiles.
- **Label** (600, 14–15px): nav links, form labels, pills.
- **Small** (400, 15px): dates, notes under a heading.

### Named Rules
**The Her Name Is Bold Rule.** On the public site only a Tutor's name is
bold. Display and Headline headings are regular weight and Card heads
medium, all tracked a touch tighter (-0.02em to -0.025em) and set with
balanced wrapping, so the names are the heaviest thing on the page.

**The One Family Rule.** The whole site, the Workspace included, uses
Instrument Sans only.

## Layout

Content sits in a centred column: 1210px for the nav and profile, 1150px
for section content. Gutters are 24px on small screens and 30px from `md`
(768px). Sections breathe with 56px of vertical padding, 80px from `md`; on
Home, 72px and 120px.

Home's hero is left-aligned, like the other public pages, so its edges line
up with the tutor grid below. Its steps and ending stay centred down the
middle. The other public pages are left-aligned throughout, since their titles
line up with the lists and forms below them.

The Home hero is the tutors. The headline, tagline and subject dropdown sit
straight on the white page, with 40px of top padding (88px from `md`). From
1210px the hero splits: the headline on the left, and the tagline with the
dropdown 28px below it in a 320px column on the right, level with the
headline's foot. The headline starts at the first card's left edge and the
dropdown ends at the last card's right edge. Narrower, they stack: the
tagline 24px under the headline, the dropdown 28px under that. The tagline
breaks only between its phrases. On a phone a "How an enquiry works ↓" link
(44px tall) follows the dropdown and jumps to the steps, which otherwise start
below every card. The tutor grid follows 44px below (56px from `md`): one
column of cards no wider than 440px, two from `md` (768px), three from `lg`
(1024px), 40px apart and 64px between rows (56px in one column). A short last
row starts at the left. "How an enquiry works"
follows the grid after the section padding and a hairline. Desktop
nav links collapse into a rounded dropdown card below `md`. The body never goes narrower than 320px.

Every public page is built the same way (`src/components/PublicPage.tsx`):
- **Opening:** an optional "All tutors" back link (only a profile has one),
  the Display title, then the Lead. A profile opens on her bold name; the enquiry page has no Lead.
- **Sections:** each under a Headline, with a hairline between them.
- **Entries:** in a list (ways, months, Past), each under a 2px indigo
  rule with an Entry heading or a Title.
- **Ending:** a Headline, one line, and one pill button level with the
  heading from `md` (`ClosingBand`); on Home all three are centred. Home ends on small classes, What's on on
  one-to-one lessons, Ways to learn on choosing a tutor, a profile on asking
  about lessons with her.

## Elevation & Depth

Note cards and paper sheets are the only things with depth: a 1px contact line and a soft
shadow below (`0 16px 30px -18px`, 45% indigo), deepening on hover. Buttons,
fields, sections and dialogs stay flat; dialogs separate themselves with a
60% indigo scrim.

**The Paper Only Rule.** A shadow means paper: a note card or a sheet. Anything else that needs
to stand out gets a block of colour or more space.

## Shapes

Note cards and paper sheets have 3px corners, like cut card. Dialogs and the mobile menu card
keep 20px corners, fields 10px, and buttons, badges and the logo disc are full
pills or circles.
Borders are 1px hairlines; intake pills use 1.5px so all three states are the
same height. There are two dividers, both straight: a 1px hairline between a page's
sections (`.section-rule`), and a 2px indigo rule above each entry in a list
(`.entry-rule`). Nothing else draws a line across the page.

## Components

### Buttons
- **Shape:** full pill.
- **Primary:** School Indigo fill, white text, 600 weight, 14px × 24px
  padding with 17px text on page sections; 14px text and 10px × 20px in
  the header; 16px × 28px, full width, for "Send enquiry".
- **Disabled:** "Send enquiry" fades to half opacity while sending.
- **Cursor:** every button, links or not, shows the pointing hand.
- **Dialog close:** the Safeguarding and Privacy dialogs end in a primary
  "Close" pill; their corner × turns Indigo Lift on hover.
- **Hover / Focus:** fill lifts to Indigo Lift over a colour transition.
  Focus shows a 2px indigo outline, 3px offset.
- **Quiet links:** "Tutor sign in" and "All tutors" are 13–14px Quiet Ink,
  turning School Indigo on hover. Footer links underline on hover.

### Intake pills
- **Style:** on tutor cards, a pill: white with a faint border for "Taking
  students" and "Few spaces left", so neither looks like a button, and Full
  Pale with a 30% indigo border and indigo text for "Full for now", so a full
  tutor stands out on every tint. A dot leads each: green, amber, then indigo.
- **Rule:** the fill, dot and words carry the meaning, so each reads the same
  on any tint.
- **Profile:** a tutor's profile shows her intake as a plain line, the dot
  and the words with no fill or border, so the hero's only solid pill is its
  button.

### Note card (signature)
The one card on the public site, in `.note-card` in `src/index.css`.
- **Shape:** 3px corners, the soft paper shadow. A tinted card and a
  tutor's white teaching-point note rest at a slight angle, up to 1.5° either
  way, set per card with `--rest`. The tutors' cards on Home lean further,
  1.5° to 2.5°, with neighbours in a row leaning opposite ways. A white note
  in Well Tutored's voice leaves `--rest` unset and sits straight.
- **Head:** the title above a 2px rule at 55% indigo (`.note-card-head`).
- **Body:** text sits on faint ruled lines (16% indigo) every 28px; each line
  of text is one rule tall (`.note-card-body`, `--rule` to change the
  spacing).
- **Hover / Focus:** a card that is a link lifts 6px and straightens over
  320ms. One that isn't (her approach card, her "How she teaches" notes) stays at
  rest, so it doesn't look pressable.

### Tutor card
- **Background:** the tutor's tint.
- **Content:** rules 26px apart: her name, her subjects, and her university
  and qualification in smaller 13px medium type, each wrapping to a second line
  rather than being cut short; a blank rule; then her whole summary (at
  most 200 characters), never cut short. A card is as tall as its words,
  with room for at least three lines of summary; cards in a row line up at
  the top.
- **Intake:** her intake pill is stuck on the card's top edge at the right,
  half on and half off, like a label.
- **Shape:** landscape. It links to her profile, and an arrow in the
  bottom right corner says so, since a phone never sees the hover lift: a
  26px indigo disc, one rule tall, with a 16px white arrow. A small space after the
  summary's last word keeps the end of its last line clear of the disc. A tutor who is full comes after
  the ones taking students.
- **On Home:** the hero's tutor grid, one card per box: one column, two
  from `md`, three from `lg`.
- **Subject icons:** on Home, each subject has its 18px line icon just
  before it, in the card's own indigo with no badge or fill, instead of commas
  and "&". Subjects sit 9px apart. The icon lines up with the text below. A
  long list wraps between subjects. The icons are hidden from screen readers. Her profile shows her
  subjects the same way under her name, with 20px icons; her card on the
  enquiry page has none.
- **Arrival:** on Home the cards are dealt onto the page once, 90ms apart
  (`.deal-in`), and not again when the subject filter brings them back.
- **Loading:** while the tutors load, nothing shows: two invisible cards,
  each as tall as a card with one line of name, subject and university,
  hold their space in the first two boxes of the same grid, so the real
  cards land where they were and no grey cards flash up first. "Loading tutors..." is for screen
  readers only.

### Service card (calendar leaf)
A Service, distinct from a tutor's note but on the same paper, so the two sit
side by side without clashing. The same card on What's on and on her profile.
- **Shape:** a straight white `.note-card` (`--tint: white`, no `--rest`)
  with a 10% indigo edge. It is unruled, so it reads as a date, not a person.
  Landscape, like the tutor card, and a little taller.
- **Top:** a block of the tutor's tint at full strength. A dated Service
  holds its date, large and medium weight, with the UK time beside it on one line:
  "Tue 12" under a month heading, "Tue 12 Jan" elsewhere. A run reads "From
  Mon 29" with its schedule ("Tuesdays 18:00–19:30") beside it. An undated
  Service on her profile holds her Availability instead, medium at 20px since
  it can run long, or "Times to suit you" at date size when she has none.
- **Places pill:** on the leaf's top edge at the right, half on and half off,
  like a tutor card's intake pill, in the Intake pill styles: "Places
  available" (green dot), "Few places left" (amber) or "Full" (Full Pale).
- **Body:** on white, the title (or the way to learn's name when it has
  none); the way-to-learn label, who runs it (left out on her
  own profile); her short description in full, never cut off;
  then, over a 20% rule, the level and subject together ("GCSE Maths"),
  whichever are filled in, the length ("4 × 90 min" for several meetings) and
  the price, "Free", or "Ask about price".
- **Link:** it opens the enquiry page for that Service, and has the tutor
  card's disc arrow in its bottom right corner; the lines at its foot stop
  short of the disc. It isn't a link and has no arrow when it can't be booked, and its pill says why, first match
  wins: grey-dot "Took place" once it has ended, grey-dot "Under way" once it
  has started, then "Full" when it or its tutor is full.
- **Past:** under Past, the same "Took place" card.
- **Grid:** one, two, then three columns, 28px apart across and 44px down,
  under month headings on What's on.

### Way-to-learn label
A way to learn's name in its card's or page's text, never a badge or a coloured tag:
"Workshop with Sophie" on a Service card.

### Services on her profile
"Learning with her name", straight under her intro: each of her current
Services as its own Service card, without her name, grouped by way to learn
in the site's order, undated first, then dated by start. Her 6 most recently
ended follow under Past.

### Paper notes
White note cards on a tutor's tint section, for her teaching points under
"How her name teaches", below About: only the points she has written, and
no section when she has none. A title over the 2px rule, then ruled body text,
each at a slight tilt because the words are hers. No white note in Well
Tutored's own voice is in use now; if one returns, the White Paper Rule
keeps it straight.

### Approach card
On a tutor's profile, her approach is a note card in her tint, headed
"Her name's approach", beside her name, subject, intake and summary.
The line breaks she writes are kept.

### Enquiry card
On the enquiry page, once a tutor is chosen in the form, her tutor card
appears beside the form, so it's clear who the enquiry is for. It is
hidden below `lg` (1024px). It links back to her profile, and asks first if
the form has been filled in.

### Page ending
Every public page ends with a `ClosingBand`: a Headline, one line, and one
pill button. From `md` the pill sits level with the heading; on a phone it
follows the line, so the line isn't stranded under the button. Home's is
`centred`: heading, line and pill stacked down the middle at every width.

A tutor's profile has no form of its own: the enquiry form lives only on
`/enquire`. Her profile ends "Ask about lessons with her name", one line
saying she replies herself, and a "Make an enquiry" pill to `/enquire` with
her chosen. It has no Safeguarding note: that sits on the enquiry page. A full
tutor's ending says she is full for now and links to the other tutors.

### Ways to learn
Every way has its own section, in the site's order: its Entry heading and
description on the left, the tutors who offer it on the right. A way nobody
offers just now keeps its place and its description; on the right, a quiet
"No tutor runs these just now" over an underlined "Ask a tutor" link to
`/enquire`, not a pill, so it doesn't compete with the tutor chips. Every
way keeps its anchor, so a profile can link to it.

### Enquiry steps
The three steps of an enquiry, worded once (`src/lib/enquiry-steps.ts`)
and shown on Home (`EnquiryStepList`): three centred columns from `md`, one
below it, each a 64px numeral (read out as "Step 1"), a 20px title and muted
text. The "Make an enquiry" pill follows them. `/enquire` leaves them out: one line under the title
says what happens next, naming the chosen tutor, and for a booking that she
will email to confirm the place.

### Enquiry receipt
Once sent, the form gives way to her note card: her tint, the outcome as an
Entry heading over the card's rule, the message on ruled lines, then a
"Back to her name's profile" pill and a quieter "Send another enquiry" link.

### Safeguarding note
One fixed paragraph on the enquiry page, under the title and the line
saying what happens next, beside the form where the details are given.
Home and tutor profiles leave it out; the footer's Safeguarding link covers
every page. A Hairline rule
above, an indigo shield icon, 15px muted text short enough to fit one line on
a laptop, ending in a bold underlined "Read how we keep students safe" that
opens the Safeguarding dialog and turns Indigo Lift on hover.

### Paper sheet
Forms sit on `.paper-sheet`: white, a Hairline edge, 3px corners and the note
card shadow, but straight and unruled, so fields stay easy to fill in.

### Inputs / Fields
- **Style:** white field, 1px Field Line border, 10px corners, 12px × 14px
  padding, 16px text. Labels sit above in 14px semibold.
- **Selects:** the same field, with an indigo chevron at the right so it
  reads as a list to open.
- **Focus:** the border turns School Indigo.
- **In code:** `fieldStyles` in `components/ui/field.ts` holds the border,
  corners and focus that every field shares, the Workspace's included.
  `PublicSelect.tsx` adds the public size and the dropdown.
- **Subject filter** (`SubjectFilter`): the same select, 260px wide (full width
  up to that on a phone), with no written label since it starts at "All
  subjects". On Home it is 320px, full width on a phone, under the tagline
  (see the Home hero above); on What's on it sits at the left under the
  Lead. It offers only subjects that
  find something and is left out when there are fewer than two. The choice is
  kept in the page address (`?subject=maths`), and an address naming any other
  subject shows everything. On What's on, months with no match disappear, and
  so does Past.
- **Error:** a plain Error Red message under the field; a submit failure shows
  in a pale red box with a red border.

### Navigation
- **Style:** an 82px bar with the round indigo logo disc (40px, the height of the header pill) and the lowercase
  wordmark "well tutored" on the left, which goes to the tutors at the top of
  Home, and the primary "Make an enquiry" pill and a quiet "Tutor sign
  in" link on the right. There is no separate tutors link: the logo is it.
- **Logo hover:** the disc and the wordmark lift to Indigo Lift together,
  like the buttons.
- **Mobile:** a toggle opens a 20px-cornered white card under the bar.
- **Logo mark:** the disc holds two hand-drawn ticks that make a "w" in
  one even line, as a teacher marks work; the last flick tapers to a point at
  the disc's edge (`src/components/layout/LogoMark.tsx`). The wordmark beside
  it spells the name in full, so the disc is hidden from screen readers.
- **Favicon:** the same disc and ticks (`public/favicon.svg`, with a heavier
  line so it shows at 16px), swapping to a white disc with indigo
  ticks in a dark browser theme, like the footer's.

### Footer
- **Style:** full-bleed School Indigo with white text, the one large dark
  surface on the site.
- **Hover:** links underline; the logo's white disc and wordmark fade to
  80% instead.

### The Workspace
The Workspace is the tool Tutors work in, so it shares the public site's
colours and font but not its page layouts.
- **Surfaces:** a Mist page with white panels, each with a Hairline edge and no
  shadow. The panels are what stand out, so don't put a Mist or
  white block straight on the page without an edge.
- **Type:** headings are medium weight and stop at 30px. No Display titles.
- **Spacing:** compact, for long forms and tables.
- **Colour:** School Indigo for actions, Indigo Lift on hover, Error Red for
  errors and deleting. Status is a small dot beside words, or a badge, never a
  tinted panel; the one exception is an archived profile's pale red one. A
  tutor's tint appears only where she picks or previews it.
- **Not used here:** tilted note cards, ruled lines and the `.paper-sheet`
  shadow.
- **Components:** the shadcn components in `src/components/ui` hold the look,
  so a screen adds only its layout and sizes, never corners, colours or borders.
  - **Corners:** 10px for panels (`Card`) and fields, 20px for dialogs, full
    pills for buttons and badges.
  - **Buttons:** solid for the main action and outline for the others. In a row
    or a table, `ghost`; `ghostDestructive` turns red on hover, for an action
    that asks to confirm first. The confirming button is `destructive`, solid
    Error Red. A link that looks like a button is one control
    (`<Button asChild>`).
  - **Fields:** the public field, 40px tall. Text is 16px on a phone, so iOS
    doesn't zoom in, and 14px from `md`. Labels are 14px semibold.
  - **Dropdown lists** have a small shadow, since they open over other fields.
- **Navigation:** a white bar with a 32px logo disc, then a row of 14px links
  that scrolls sideways on a phone. The current page sits on a Mist pill.
- **Sign-in and sign-up:** public pages with a Mist background. Clerk's form
  takes its colours from the same variables, in `src/app/ClerkApp.tsx`.

## Do's and Don'ts

### Do:
- **Do** let each tutor's tint be the only colour on the page, at full
  strength.
- **Do** set tutors' names large and bold; the name is the headline of her
  card.
- **Do** use School Indigo for every piece of text and every primary button.
- **Do** use the note card for any card, and keep every other surface flat.
- **Do** keep public headings in Instrument Sans at regular or medium
  weight; keep bold for Tutor names.

### Don't:
- **Don't** drift towards old-school academic: no crests, Latin mottos, serif
  parchment or bookplate framing on the public site.
- **Don't** use pink-and-pretty branding, hearts or sparkles; the readers are
  teenage girls, not little girls.
- **Don't** use stock photographs of smiling students. Only the real tutors
  represent Well Tutored.
- **Don't** add marketplace UI: search bars, star ratings, price-sorted
  grids, or any filter beyond the one subject dropdown.
- **Don't** add shadows outside paper, gradients or a brand accent
  colour to public pages.
- **Don't** use a tint as text colour or as a pale wash.
