"""Sample Tutors, Resources and Services for a local database. Mirrors src/seed.ts.

Run it once the tables exist: `uv run python -m app.seed`. It adds only what is
missing, so running it again neither duplicates anything nor undoes your changes.
"""

from datetime import date, timedelta

from sqlmodel import Session, col, select

from app.core.config import get_settings
from app.core.db import get_engine
from app.domain.resources import ResourceType
from app.domain.services import Intake, PriceUnit, WayToLearn, uk_today
from app.models import Resource, Service, Tutor

# Each function builds new rows on every call, because a row belongs to the
# session it is added to.


def sample_tutors() -> list[Tutor]:
    # The summaries differ in length on purpose, so Home's cards do too.
    return [
        Tutor(
            slug="maya-shah",
            name="Maya Shah",
            first_name="Maya",
            last_name="Shah",
            initials="MS",
            subjects=["English"],
            university="University of Cambridge",
            qualification="First-class BA (Hons), English",
            experience="\n".join(
                [
                    "Sep 2021 – Present | Private English tutor",
                    (
                        "GCSE and A-level English Literature and Language, with a focus on essay "
                        "writing."
                    ),
                    "",
                    "Sep 2018 – Jul 2021 | English teacher, a secondary school in Cambridge",
                    "Taught Key Stage 3 to A level and ran the sixth-form debating society.",
                    "",
                    "Jul 2017 – Aug 2017 | Editorial intern, an educational publisher",
                ]
            ),
            education="\n".join(
                [
                    "Sep 2017 – Jul 2018 | PGCE Secondary English, University of Cambridge",
                    "",
                    "Oct 2014 – Jun 2017 | University of Cambridge",
                    "BA (Hons) English, First Class",
                    "",
                    "Sep 2012 – Jun 2014 | A levels",
                    "English Literature (A*), History (A*), French (A)",
                ]
            ),
            profile_summary=(
                "Maya helps GCSE and A-level English students turn half-formed ideas into"
                " clear, confident arguments they can make their own."
            ),
            teaching_intro=(
                "Sessions are built around conversation. Maya asks careful questions, "
                "follows the interesting thread, and helps students turn a half-formed "
                "thought into an argument they can stand behind."
            ),
            teaching_points=[
                {
                    "title": "Start with why",
                    "body": (
                        "Before reaching for a structure, Maya wants to know what you noticed, "
                        "and why it stayed with you."
                    ),
                },
                {
                    "title": "Make it yours",
                    "body": (
                        "There are no model paragraphs to copy. She helps you build language that"
                        " sounds like you at your most clear."
                    ),
                },
                {
                    "title": "Edit kindly",
                    "body": (
                        "Feedback is specific and usable: one sentence, one choice, one small "
                        "next step at a time."
                    ),
                },
            ],
            availability="Weekday evenings after 4pm and Saturday mornings",
            tint="#D98F7F",
            sort_order=1,
        ),
        Tutor(
            slug="sophie-williams",
            name="Sophie Williams",
            first_name="Sophie",
            last_name="Williams",
            initials="SW",
            subjects=["Maths", "Chemistry"],
            university="University of Oxford",
            qualification="MChem, Chemistry",
            experience="\n".join(
                [
                    "Sep 2020 – Present | Private maths and chemistry tutor",
                    (
                        "GCSE and A-level students, including exam preparation and Oxbridge "
                        "interview practice."
                    ),
                    "",
                    "Sep 2017 – Aug 2020 | Analytical chemist, a pharmaceutical company",
                    "Developed and validated test methods, and trained new laboratory staff.",
                    "",
                    "Oct 2016 – Jun 2017 | Volunteer maths mentor, a local secondary school",
                ]
            ),
            profile_summary=(
                "Sophie makes difficult GCSE and A-level maths and chemistry feel "
                "manageable and connected."
            ),
            teaching_intro=(
                "Sessions are calm, structured and practical. Sophie breaks difficult "
                "problems into steps, then gives students space to test their own "
                "reasoning and build confidence."
            ),
            teaching_points=[
                {
                    "title": "Find the first step",
                    "body": (
                        "Sophie helps you identify the information you already have before "
                        "deciding which method fits the problem."
                    ),
                },
                {
                    "title": "Think it through",
                    "body": (
                        "You will explain each step in your own words, so the method becomes "
                        "something you understand rather than a pattern you memorise."
                    ),
                },
                {
                    "title": "Practise with purpose",
                    "body": (
                        "Each example has a job: strengthen a foundation, expose a gap, or "
                        "prepare you for the next challenge."
                    ),
                },
            ],
            availability="Tuesday to Thursday, 5pm to 8pm",
            tint="#D8B267",
            sort_order=2,
        ),
        Tutor(
            slug="amina-patel",
            name="Amina Patel",
            first_name="Amina",
            last_name="Patel",
            initials="AP",
            subjects=["Biology", "Psychology"],
            university="University of Edinburgh",
            qualification="BSc (Hons), Neuroscience",
            profile_summary=(
                "Amina helps GCSE and A-level students connect complex biology and "
                "psychology ideas through clear explanations, memorable examples and "
                "plenty of practice putting each one into their own words."
            ),
            teaching_intro=(
                "Sessions are curious, visual and rooted in understanding. Amina helps "
                "students connect the detail of a topic to the bigger picture, then "
                "practise explaining it in their own words."
            ),
            teaching_points=[
                {
                    "title": "See the whole picture",
                    "body": (
                        "Amina starts by connecting new ideas to what you already know, so facts "
                        "have somewhere useful to land."
                    ),
                },
                {
                    "title": "Explain it simply",
                    "body": (
                        "If you can explain a process clearly, you understand it. Amina uses "
                        "diagrams and conversation to find the clearest version."
                    ),
                },
                {
                    "title": "Remember with meaning",
                    "body": (
                        "Revision becomes more memorable when examples, processes and vocabulary "
                        "are connected rather than learned in isolation."
                    ),
                },
            ],
            availability="Weekends, plus Monday and Wednesday after school",
            tint="#B5A1CC",
            sort_order=3,
        ),
        Tutor(
            slug="clara-montgomery-abernethy",
            name="Clara Montgomery-Abernethy",
            first_name="Clara",
            last_name="Montgomery-Abernethy",
            initials="CM",
            subjects=["History", "Politics"],
            university="London School of Economics",
            qualification="BA (Hons), History",
            profile_summary=(
                "Clara helps GCSE and A-level students turn detailed reading into "
                "confident arguments, with structure that makes complex ideas feel "
                "manageable."
            ),
            teaching_intro=(
                "Clara's sessions begin with the question behind the question. Together, "
                "you will test interpretations, organise evidence and shape an argument "
                "that feels precise and genuinely yours."
            ),
            teaching_points=[
                {
                    "title": "Question the evidence",
                    "body": (
                        "Clara helps you notice what a source says, what it assumes and how much "
                        "weight it can really carry."
                    ),
                },
                {
                    "title": "Build the thread",
                    "body": (
                        "Strong essays are easier to write when each point has a clear job. Clara"
                        " helps you plan the line of thought before the prose."
                    ),
                },
                {
                    "title": "Speak it first",
                    "body": (
                        "Talking through an idea often reveals the argument hiding inside it. "
                        "Clara uses discussion to help you find your clearest phrasing."
                    ),
                },
            ],
            availability="Weekday afternoons from 3:30pm, and some Sunday mornings",
            tint="#83B7B0",
            sort_order=4,
        ),
        Tutor(
            slug="nora-lewis",
            name="Nora Lewis",
            first_name="Nora",
            last_name="Lewis",
            initials="NL",
            subjects=["Physics"],
            university="University of Bristol",
            qualification="BSc (Hons), Physics",
            profile_summary=(
                "Nora helps GCSE and A-level students make difficult physics ideas feel "
                "clear, connected and manageable."
            ),
            teaching_intro=(
                "Nora's sessions are calm and practical. She breaks complex ideas into "
                "smaller steps, then gives students time to test their understanding and "
                "build confidence."
            ),
            teaching_points=[
                {
                    "title": "Start with the picture",
                    "body": (
                        "Nora uses diagrams and plain language to make the shape of a problem "
                        "visible before choosing a formula."
                    ),
                },
                {
                    "title": "Work it through",
                    "body": (
                        "Each step is explained and checked, so students can see why a method "
                        "works rather than memorising a pattern."
                    ),
                },
                {
                    "title": "Build confidence",
                    "body": (
                        "Practice focuses on the next useful challenge, helping students "
                        "recognise their progress as well as their gaps."
                    ),
                },
            ],
            tint="#C7A6A0",
            sort_order=5,
        ),
    ]


def sample_resources(tutor_ids: dict[str, int]) -> list[Resource]:
    return [
        Resource(
            slug="how-to-write-an-introduction",
            tutor_id=tutor_ids["maya-shah"],
            title="How to write an introduction that answers the question",
            subject="English",
            level="GCSE & A-level",
            type=ResourceType.GUIDE,
            read_minutes=8,
            excerpt=(
                "A practical way to move from a blank page to a clear, purposeful opening"
                " paragraph."
            ),
            body=(
                "A strong introduction does not need to sound impressive. It needs to "
                "show that you understand the question and know where your argument is "
                "going."
            ),
            sections=[
                {
                    "id": "begin-with-question",
                    "heading": "Begin with the question",
                    "body": (
                        "Underline the words that tell you what kind of judgement is needed. Your"
                        " opening should respond to those words directly."
                    ),
                },
                {
                    "id": "make-a-claim",
                    "heading": "Make one clear claim",
                    "body": (
                        "Give the reader the main idea your essay will test. It can be nuanced, "
                        "but it should still be possible to disagree with it."
                    ),
                },
                {
                    "id": "leave-room",
                    "heading": "Leave yourself room to think",
                    "body": (
                        "An introduction is a promise, not a prison. Use language that gives your"
                        " argument room to develop."
                    ),
                },
            ],
            published_at=date(2026, 9, 10),
            tint="#e7c4b3",
        ),
        Resource(
            slug="kinder-way-to-revise",
            tutor_id=tutor_ids["maya-shah"],
            title="A kinder way to revise for A-levels",
            subject="Study habits",
            level="A-level",
            type=ResourceType.STUDY_NOTE,
            read_minutes=6,
            excerpt=(
                "Small, repeatable changes that make revision feel less like a "
                "last-minute emergency."
            ),
            body=(
                "Revision works best when it is repeatable. A short plan you can return "
                "to is more useful than an ambitious plan you avoid."
            ),
            sections=[
                {
                    "id": "small-start",
                    "heading": "Start smaller than you think",
                    "body": (
                        "Choose one topic and one useful action. A twenty-minute review completed"
                        " today is better than a perfect timetable postponed."
                    ),
                },
                {
                    "id": "active",
                    "heading": "Make recall active",
                    "body": (
                        "Close the book and retrieve what you know. Then use your notes to repair"
                        " the gaps."
                    ),
                },
            ],
            published_at=date(2026, 9, 8),
            tint="#c8d8c8",
        ),
        Resource(
            slug="algebra-stops-behaving",
            tutor_id=tutor_ids["sophie-williams"],
            title="What to do when the algebra stops behaving",
            subject="Maths",
            level="GCSE & A-level",
            type=ResourceType.STUDY_NOTE,
            read_minutes=5,
            excerpt=(
                "A calm reset for the point where a familiar method suddenly stops making sense."
            ),
            body=(
                "When algebra becomes confusing, return to the line before the confusion."
                " Most mistakes become visible when each operation is named clearly."
            ),
            sections=[
                {
                    "id": "slow-line",
                    "heading": "Slow down one line",
                    "body": (
                        "Write the operation beside the step: expand, collect, divide, "
                        "substitute. This makes hidden jumps easier to find."
                    ),
                },
                {
                    "id": "check",
                    "heading": "Check with a simple value",
                    "body": (
                        "Try a small number in the original expression and your result. If they "
                        "disagree, you know exactly where to look."
                    ),
                },
            ],
            published_at=date(2026, 9, 6),
            tint="#e0d1b8",
        ),
        Resource(
            slug="chemistry-mark-scheme",
            tutor_id=tutor_ids["sophie-williams"],
            title="The chemistry mark scheme, translated",
            subject="Chemistry",
            level="A-level",
            type=ResourceType.REVISION_NOTES,
            read_minutes=7,
            excerpt=(
                "How to recognise the precise language examiners reward without making "
                "every answer sound rehearsed."
            ),
            body=(
                "Mark schemes reward scientific precision. The aim is not to memorise "
                "whole sentences, but to know which relationships and conditions must be "
                "stated."
            ),
            sections=[
                {
                    "id": "command",
                    "heading": "Read the command word",
                    "body": (
                        "Explain, describe and calculate ask for different kinds of evidence. "
                        "Match the structure of your answer to the instruction."
                    ),
                },
                {
                    "id": "keywords",
                    "heading": "Use key terms in context",
                    "body": (
                        "A technical term earns credit when it explains the relationship in the "
                        "question, not when it appears as an isolated word."
                    ),
                },
            ],
            published_at=date(2026, 9, 4),
            tint="#d7c9b3",
        ),
    ]


# A Tutor's Intake comes from all their Services, so between them the Tutors show
# all three: Maya and Amina (through her weekly group) are taking students, Sophie
# and Clara have few spaces left, and Nora is full. None of those depends on a
# dated Service, so they hold as the dates pass.
ONE_TO_ONE_INTAKES = {
    "maya-shah": Intake.ACCEPTING,
    "sophie-williams": Intake.LIMITED,
    "amina-patel": Intake.LIMITED,
    "clara-montgomery-abernethy": Intake.LIMITED,
    "nora-lewis": Intake.FULL,
}


def sample_services(tutor_ids: dict[str, int], today: date) -> list[Service]:
    """Upcoming Services start a few weeks to a few months from `today`, and past
    ones up to ten weeks before it. Pair lessons are left out, and revision
    courses are only in the past, so the public pages also show ways to learn
    that nobody offers."""
    one_to_one = [
        Service(
            tutor_id=tutor_ids[slug],
            way=WayToLearn.ONE_TO_ONE,
            price_pence=5000,
            price_unit=PriceUnit.PER_LESSON,
            minutes=60,
            intake=intake,
        )
        for slug, intake in ONE_TO_ONE_INTAKES.items()
    ]
    return [
        *one_to_one,
        Service(
            tutor_id=tutor_ids["amina-patel"],
            way=WayToLearn.GROUP,
            title="A-level Biology weekly group",
            description=(
                "A small group working through the AQA course week by week, with exam "
                "questions every session."
            ),
            subject="Biology",
            level="A-level",
            price_pence=2200,
            price_unit=PriceUnit.PER_LESSON,
            minutes=75,
            max_students=5,
            schedule="Tuesdays, 6pm",
        ),
        Service(
            tutor_id=tutor_ids["nora-lewis"],
            way=WayToLearn.GROUP,
            title="Electricity in three weeks",
            intake=Intake.FULL,
            note=("Three evening lessons on circuits, for students who keep losing marks on them."),
            description=(
                "Circuits, resistance and power: the topic students most often lose marks"
                " on, in three short lessons."
            ),
            subject="Physics",
            level="GCSE",
            price_pence=6000,
            price_unit=PriceUnit.TOTAL,
            minutes=60,
            max_students=5,
            starts_at=today + timedelta(days=21),
            ends_at=today + timedelta(days=35),
            meetings=3,
            schedule="Weekly, 6pm",
        ),
        Service(
            tutor_id=tutor_ids["maya-shah"],
            way=WayToLearn.WORKSHOP,
            title="Writing a strong essay introduction",
            description=(
                "One session on opening an English Literature essay: framing the "
                "question, a clear argument, and getting to the point."
            ),
            subject="English",
            level="GCSE",
            price_pence=2000,
            price_unit=PriceUnit.TOTAL,
            minutes=90,
            max_students=8,
            starts_at=today + timedelta(days=48),
            schedule="10:00–11:30",
        ),
        Service(
            tutor_id=tutor_ids["sophie-williams"],
            way=WayToLearn.WALKING_TALKING_MOCK,
            title="AQA Chemistry Paper 1",
            intake=Intake.LIMITED,
            description=(
                "I sit a real past paper live and talk through every decision. Follow "
                "along and ask questions."
            ),
            subject="Chemistry",
            level="GCSE Higher Tier",
            price_pence=1000,
            price_unit=PriceUnit.TOTAL,
            minutes=105,
            starts_at=today + timedelta(days=131),
            schedule="09:00–10:45",
        ),
        Service(
            tutor_id=tutor_ids["sophie-williams"],
            way=WayToLearn.WALKING_TALKING_MOCK,
            title="AQA Maths Paper 1",
            description=(
                "I sit a real past paper live and talk through every decision. Follow "
                "along and ask questions."
            ),
            subject="Maths",
            level="GCSE Higher Tier",
            price_pence=1000,
            price_unit=PriceUnit.TOTAL,
            minutes=90,
            starts_at=today - timedelta(days=14),
            schedule="10:00–11:30",
        ),
        Service(
            tutor_id=tutor_ids["maya-shah"],
            way=WayToLearn.WORKSHOP,
            title="Unseen poetry: a way in",
            note="A calm method for the poem you have never seen before.",
            subject="English",
            level="GCSE",
            price_pence=2000,
            price_unit=PriceUnit.TOTAL,
            minutes=90,
            max_students=8,
            starts_at=today - timedelta(days=30),
            schedule="10:00–11:30",
        ),
        Service(
            tutor_id=tutor_ids["clara-montgomery-abernethy"],
            way=WayToLearn.REVISION_COURSE,
            title="Half-term History revision",
            description=(
                "Four linked sessions on the Tudors paper, with timed exam questions done together."
            ),
            subject="History",
            level="A-level",
            price_pence=16000,
            price_unit=PriceUnit.TOTAL,
            minutes=120,
            max_students=6,
            starts_at=today - timedelta(days=55),
            ends_at=today - timedelta(days=52),
            meetings=4,
            schedule="Monday to Thursday mornings",
        ),
        Service(
            tutor_id=tutor_ids["amina-patel"],
            way=WayToLearn.GROUP,
            title="Cell biology in three weeks",
            note="Three lessons on cell structure, transport and division.",
            subject="Biology",
            level="GCSE",
            price_pence=6000,
            price_unit=PriceUnit.TOTAL,
            minutes=60,
            max_students=5,
            starts_at=today - timedelta(days=70),
            ends_at=today - timedelta(days=56),
            meetings=3,
            schedule="Weekly, 5pm",
        ),
    ]


def add_sample_content(session: Session) -> None:
    """Adds the sample rows that aren't there yet, and changes no others."""
    tutors = sample_tutors()
    slugs = [tutor.slug for tutor in tutors]
    known_tutors = set(session.exec(select(Tutor.slug)))
    session.add_all(tutor for tutor in tutors if tutor.slug not in known_tutors)
    session.flush()  # inserts the Tutors, so that they have ids

    rows = session.exec(select(Tutor.slug, Tutor.id).where(col(Tutor.slug).in_(slugs)))
    tutor_ids = {slug: id for slug, id in rows if id is not None}

    known_resources = set(session.exec(select(Resource.slug)))
    session.add_all(
        resource for resource in sample_resources(tutor_ids) if resource.slug not in known_resources
    )

    # A Service has no slug, so it is known by its Tutor, way to learn and title.
    known_services = set(session.exec(select(Service.tutor_id, Service.way, Service.title)))
    session.add_all(
        service
        for service in sample_services(tutor_ids, uk_today())
        if (service.tutor_id, service.way, service.title) not in known_services
    )
    session.commit()


def main() -> None:
    # Only production has a Public Origin. Its visitors must never see made-up Tutors.
    if get_settings().public_origin.strip():
        raise SystemExit("PUBLIC_ORIGIN is set, so this may be production. Nothing was added.")
    with Session(get_engine()) as session:
        add_sample_content(session)
    print("The sample content is in the database.")


if __name__ == "__main__":
    main()
