"""How each way to learn is described. Mirrors src/domain/ways-to-learn.ts.

The wording is the Owner's: about the approach, never a topic.
"""

from dataclasses import dataclass

from app.domain.services import WayToLearn


@dataclass(frozen=True)
class WayDescription:
    label: str
    plural: str
    short: str  # one line, for lists and the Workspace editor
    description: str


WAYS_TO_LEARN = {
    WayToLearn.ONE_TO_ONE: WayDescription(
        label="One-to-one",
        plural="One-to-one lessons",
        short="Lessons for one student, at her pace.",
        description=(
            "Lessons for one student, at her pace and on her own course, exam board or goal. "
            "Usually weekly and ongoing, though some tutors may also offer a single lesson "
            "on a set date."
        ),
    ),
    WayToLearn.PAIR: WayDescription(
        label="Pair",
        plural="Pair lessons",
        short="Two students at a similar level, sharing a lesson and the cost.",
        description=(
            "Two students at a similar level, often friends or siblings, sharing one lesson "
            "and splitting the cost. It works best when both are working towards the same "
            "exam."
        ),
    ),
    WayToLearn.GROUP: WayDescription(
        label="Group",
        plural="Group lessons",
        short="Lessons for a small group at a similar level, ongoing or on one topic.",
        description=(
            "Lessons for a small group of students at a similar level, usually three to six. "
            "Either weekly and ongoing, working through the course together, or a short run "
            "of two to four lessons on one topic students often find hard, booked as a "
            "whole. Often cheaper per student than one-to-one."
        ),
    ),
    WayToLearn.WALKING_TALKING_MOCK: WayDescription(
        label="Walking-talking mock",
        plural="Walking-talking mocks",
        short="A real exam paper, worked through live while students follow along.",
        description=(
            "The tutor sits a real past paper live on screen and talks through every "
            "decision as she makes it: how she reads the question, plans, and manages the "
            "clock. Students watch, try the same question alongside her if they like, and "
            "ask questions as she goes."
        ),
    ),
    WayToLearn.WORKSHOP: WayDescription(
        label="Workshop",
        plural="Workshops",
        short="One session on a single skill.",
        description=(
            "A single session on one skill or question type. Students work through examples "
            "together and leave with something they can use in their next piece of work."
        ),
    ),
    WayToLearn.REVISION_COURSE: WayDescription(
        label="Revision course",
        plural="Revision courses",
        short="Several linked sessions before an exam, booked as one.",
        description=(
            "Several linked sessions, usually over a holiday, that often cover a whole paper "
            "or a year of content before the exam. Booked as one course, with exam questions "
            "done together along the way."
        ),
    ),
}
