import { useEffect, useRef, useState } from "react";
import * as React from "react";
import { useCreateEnquiry, type EnquiryReceipt } from "@/client";
import { ChevronDown } from "lucide-react";
import { Link } from "wouter";
import type { Tutor } from "@/client";
import { pillButton } from "@/components/PublicPage";
import { subjectsLine } from "@/lib/subjects";

interface EnquiryFormProps {
  tutors?: Tutor[];
  // The tutor to start with in the list, such as one named in the link.
  initialTutorSlug?: string;
  // The Service to start with, from "Ask about this" or "Book a place".
  initialServiceId?: number;
  // The chosen tutor's open Services, once loaded, and whose they are, so a
  // list still loading for a tutor just left isn't shown under the new one.
  tutorServices?: { tutorSlug: string; options: ServiceOption[] };
  // Which tutor and Service are chosen, so the page can show her card or the
  // Service and keep the link in step. 0 is Not sure yet.
  onChoiceChange?: (tutorSlug: string, serviceId: number) => void;
  // Whether anything has been typed or picked beyond the tutor and the way
  // to learn, so the page can warn before leaving it.
  onDirtyChange?: (dirty: boolean) => void;
}

// One of her Services under "How would you like to learn?", with what
// choosing it fills in.
export type ServiceOption = {
  id: number;
  label: string;
  message: string;
  subjectLevel: string;
  // A dated Service: "Book a place", and a receipt that says she'll confirm it.
  booking: boolean;
};

type Choice = { tutors: Tutor[]; tutorSlug: string; option?: ServiceOption };

// The message starts as a short note to the chosen tutor, ready to send or
// to change, and follows the tutor and the way to learn until it is edited.
function startingMessage({ tutors, tutorSlug, option }: Choice) {
  if (option) return option.message;
  const firstName = tutors.find((tutor) => tutor.slug === tutorSlug)?.firstName;
  return `Hi ${firstName || "there"},\nI'd like to find out more about lessons with you and how you work.`;
}

const fieldClass = "rounded-[10px] border border-input bg-card px-3.5 py-2.5 text-[16px] font-normal text-foreground placeholder:text-muted-foreground focus:border-foreground outline-none transition-colors";

export function EnquiryForm({
  tutors = [],
  initialTutorSlug = "",
  initialServiceId = 0,
  tutorServices,
  onChoiceChange,
  onDirtyChange,
}: EnquiryFormProps) {
  const createEnquiry = useCreateEnquiry();
  const [receipt, setReceipt] = useState<EnquiryReceipt | null>(null);
  // Who the enquiry went to, for the receipt's tint and the way back to her,
  // and whether it was a booking, for its wording.
  const [sentTo, setSentTo] = useState<Tutor | undefined>(undefined);
  const [sentBooking, setSentBooking] = useState(false);
  // The address she will reply to, shown on the receipt so a typo can be caught.
  const [replyTo, setReplyTo] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const receiptRef = useRef<HTMLDivElement>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const submissionInFlight = useRef(false);
  const focusFirstFieldOnReset = useRef(false);
  const fieldRefs = useRef<Record<string, HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null>>({});

  const optionsFor = (tutorSlug: string) =>
    tutorServices && tutorServices.tutorSlug === tutorSlug ? tutorServices.options : [];
  const optionFor = (tutorSlug: string, serviceId: number) =>
    optionsFor(tutorSlug).find((option) => option.id === serviceId);
  const blankForm = () => ({
    name: "",
    email: "",
    tutorSlug: initialTutorSlug,
    serviceId: initialServiceId,
    studentName: "",
    studentAge: "",
    message: startingMessage({ tutors, tutorSlug: initialTutorSlug, option: optionFor(initialTutorSlug, initialServiceId) }),
  });
  const [form, setForm] = useState(blankForm);

  const options = optionsFor(form.tutorSlug);
  const chosen = options.find((option) => option.id === form.serviceId);
  const chosenTutor = tutors.find((tutor) => tutor.slug === form.tutorSlug);

  // Tell the page what's chosen, so it can show her card or the Service.
  const chosenId = chosen?.id ?? 0;
  useEffect(() => {
    onChoiceChange?.(form.tutorSlug, chosenId);
  }, [form.tutorSlug, chosenId, onChoiceChange]);

  // Choosing a tutor or a way to learn alone doesn't count: only what's typed.
  const messageEdited = form.message.trim() !== "" && form.message !== startingMessage({ tutors, tutorSlug: form.tutorSlug, option: chosen });
  const isDirty = !receipt && ([form.name, form.email, form.studentName, form.studentAge]
    .some((value) => value.trim() !== "") || messageEdited);
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const update = (key: "name" | "email" | "studentName" | "studentAge" | "message", value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setSubmitError("");
  };

  // A new tutor or way to learn: the message follows unless it was edited.
  // A new tutor starts again at Not sure yet, since her Services differ.
  const choose = (tutorSlug: string, serviceId: number) => {
    setForm(prev => {
      const before = startingMessage({ tutors, tutorSlug: prev.tutorSlug, option: optionFor(prev.tutorSlug, prev.serviceId) });
      const next = { ...prev, tutorSlug, serviceId: tutorSlug === prev.tutorSlug ? serviceId : 0 };
      if (prev.message === before) {
        next.message = startingMessage({ tutors, tutorSlug, option: optionFor(next.tutorSlug, next.serviceId) });
      }
      return next;
    });
    setSubmitError("");
  };

  const errors: Record<string, string> = {};
  // In the order the fields appear, so a failed submit focuses the first one.
  if (!form.tutorSlug) errors.tutorSlug = "Choose a tutor.";
  if (!form.name.trim()) errors.name = "Enter the parent or guardian's name.";
  if (!form.email.trim()) {
    errors.email = "Enter an email address.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!form.studentName.trim()) errors.studentName = "Enter the student's name.";
  if (!form.studentAge) errors.studentAge = "Choose the student's age.";
  if (!form.message.trim()) {
    errors.message = "Tell us a little about what support would help.";
  } else if (form.message.trim().length < 10) {
    errors.message = "Use at least 10 characters so the tutor has useful context.";
  }

  const isComplete = Object.keys(errors).length === 0;
  const showError = (key: string) => Boolean(errors[key] && (attemptedSubmit || touched[key]));
  const markTouched = (key: string) => {
    setTouched(prev => ({ ...prev, [key]: true }));
  };

  useEffect(() => {
    if (receipt) {
      receiptRef.current?.focus();
    } else if (focusFirstFieldOnReset.current) {
      focusFirstFieldOnReset.current = false;
      (fieldRefs.current.tutorSlug ?? fieldRefs.current.name)?.focus();
    }
  }, [receipt]);

  useEffect(() => {
    if (submitError) {
      submitButtonRef.current?.focus();
    }
  }, [submitError]);

  const handleReset = () => {
    focusFirstFieldOnReset.current = true;
    setReceipt(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    setTouched(Object.keys(form).reduce<Record<string, boolean>>((result, key) => {
      result[key] = true;
      return result;
    }, {}));
    if (!isComplete || submissionInFlight.current || createEnquiry.isPending) {
      const firstInvalid = Object.keys(errors).find((key) => errors[key]);
      if (firstInvalid) fieldRefs.current[firstInvalid]?.focus();
      return;
    }
    setSubmitError("");
    submissionInFlight.current = true;
    setIsSubmitting(true);

    // The subject and level come from the Service chosen, or are her subjects
    // for Not sure yet; the message says which.
    createEnquiry.mutate({
      data: {
        name: form.name,
        email: form.email,
        tutorSlug: form.tutorSlug,
        studentName: form.studentName,
        studentAge: form.studentAge,
        subjectLevel: chosen?.subjectLevel ?? subjectsLine(chosenTutor?.subjects ?? []),
        message: form.message,
      }
    }, {
      onSuccess: (result) => {
        submissionInFlight.current = false;
        setIsSubmitting(false);
        setSentTo(chosenTutor);
        setSentBooking(Boolean(chosen?.booking));
        setReplyTo(form.email.trim());
        setReceipt(result);
        setForm(blankForm());
        setAttemptedSubmit(false);
        setTouched({});
      },
      onError: () => {
        submissionInFlight.current = false;
        setIsSubmitting(false);
        setSubmitError("We could not record your enquiry. Please check the details and try again.");
      }
    });
  };

  // The receipt is her note card: her tint, who has the enquiry, how she will
  // reply, and the way back to her profile.
  if (receipt) {
    return (
      <div
        ref={receiptRef}
        className="note-card max-w-[520px] px-[26px] md:px-[34px] pt-[24px] md:pt-[30px] pb-[28px] md:pb-[34px]"
        style={{ "--tint": sentTo?.tint ?? "hsl(var(--card))", "--rest": "-1deg" } as React.CSSProperties}
        data-testid="enquiry-success"
        role="status"
        aria-live="polite"
        tabIndex={-1}
      >
        <h2 className="note-card-head heading-entry m-0 pb-[12px]">
          Enquiry sent to {sentTo?.firstName ?? receipt.tutorName}
        </h2>
        {/* One message whatever the delivery state: the enquiry is saved either
            way, and only the Workspace needs the real state. */}
        <p className="note-card-body text-[17px] m-0 mt-[14px]">
          {sentBooking ? "She'll confirm your place by email to " : "She'll reply by email to "}
          <span className="[overflow-wrap:anywhere]">{replyTo}</span>. You don't need to do anything else.
        </p>
        <div className="mt-[28px] flex flex-wrap items-center gap-x-[24px] gap-y-[14px]">
          {sentTo && (
            <Link href={`/tutors/${sentTo.slug}`} className={pillButton} data-testid="enquiry-back-to-profile">
              Back to {sentTo.firstName}'s profile
            </Link>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="text-[15px] font-semibold text-foreground underline underline-offset-4 decoration-foreground/40 hover:decoration-foreground"
            data-testid="enquiry-reset"
          >
            Send another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="enquire" className="paper-sheet p-6 md:p-8" data-testid="enquiry-form-container">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
        data-testid="enquiry-form"
        noValidate
      >
        {/* The tutor first: the tutor chosen sets her card, the line under
            the title, the opening message and the ways to learn below. */}
        {tutors.length > 0 && (
          <label htmlFor="enquiry-tutor" className="flex flex-col gap-1.5 text-[14px] font-semibold text-foreground">
            Tutor you are interested in *
            <span className="relative flex items-center">
              <select
                id="enquiry-tutor"
                name="tutorSlug"
                ref={(element) => { fieldRefs.current.tutorSlug = element; }}
                className={`${fieldClass} appearance-none w-full pr-12`}
                value={form.tutorSlug}
                onChange={e => choose(e.target.value, 0)}
                onBlur={() => markTouched("tutorSlug")}
                aria-invalid={showError("tutorSlug")}
                aria-describedby={showError("tutorSlug") ? "enquiry-tutor-error" : undefined}
                data-testid="input-tutor-select"
              >
                <option value="">Select a tutor</option>
                {tutors.map(t => (
                  <option key={t.slug} value={t.slug}>{t.name} ({subjectsLine(t.subjects)})</option>
                ))}
              </select>
              <ChevronDown size={18} className="pointer-events-none absolute right-4 text-foreground" aria-hidden="true" />
            </span>
            {showError("tutorSlug") && <span id="enquiry-tutor-error" className="font-normal text-destructive" role="alert">{errors.tutorSlug}</span>}
          </label>
        )}

        {/* Her open Services, then Not sure yet, chosen to start with. Hidden
            until a tutor is chosen, and when she has none open. */}
        {options.length > 0 && (
          <fieldset className="m-0 p-0 border-0 min-w-0" data-testid="enquiry-how-to-learn">
            <legend className="p-0 mb-1.5 text-[14px] font-semibold text-foreground">How would you like to learn?</legend>
            <div className="flex flex-col gap-2">
              {[...options.map((option) => ({ id: option.id, label: option.label })), { id: 0, label: "Not sure yet" }].map(({ id, label }) => (
                <label
                  key={id}
                  htmlFor={`enquiry-way-${id || "not-sure"}`}
                  className={`${fieldClass} flex items-center gap-3 cursor-pointer has-[:checked]:border-foreground has-[:focus-visible]:border-foreground`}
                >
                  <input
                    id={`enquiry-way-${id || "not-sure"}`}
                    type="radio"
                    name="serviceId"
                    value={id}
                    checked={form.serviceId === id || (id === 0 && !chosen)}
                    onChange={() => choose(form.tutorSlug, id)}
                    className="shrink-0 w-[18px] h-[18px] accent-foreground"
                    data-testid={`input-way-${id || "not-sure"}`}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {/* Parent Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label htmlFor="enquiry-parent-name" className="flex flex-col gap-1.5 text-[14px] font-semibold text-foreground">
            Parent or guardian name *
            <input 
              id="enquiry-parent-name"
              name="name"
              type="text"
              autoComplete="name"
              ref={(element) => { fieldRefs.current.name = element; }}
              className="rounded-[10px] border border-input bg-card px-3.5 py-2.5 text-[16px] font-normal text-foreground placeholder:text-muted-foreground focus:border-foreground outline-none transition-colors"
              placeholder="e.g. Eleanor James"
              value={form.name}
              onChange={e => update("name", e.target.value)}
              onBlur={() => markTouched("name")}
              aria-invalid={showError("name")}
              aria-describedby={showError("name") ? "enquiry-parent-name-error" : undefined}
              data-testid="input-parent-name"
            />
            {showError("name") && <span id="enquiry-parent-name-error" className="font-normal text-destructive" role="alert">{errors.name}</span>}
          </label>
          <label htmlFor="enquiry-parent-email" className="flex flex-col gap-1.5 text-[14px] font-semibold text-foreground">
            Email address *
            <input 
              id="enquiry-parent-email"
              name="email"
              type="email"
              autoComplete="email"
              ref={(element) => { fieldRefs.current.email = element; }}
              className="rounded-[10px] border border-input bg-card px-3.5 py-2.5 text-[16px] font-normal text-foreground placeholder:text-muted-foreground focus:border-foreground outline-none transition-colors"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => update("email", e.target.value)}
              onBlur={() => markTouched("email")}
              aria-invalid={showError("email")}
              aria-describedby={showError("email") ? "enquiry-parent-email-error" : undefined}
              data-testid="input-parent-email"
            />
            {showError("email") && <span id="enquiry-parent-email-error" className="font-normal text-destructive" role="alert">{errors.email}</span>}
          </label>
        </div>

        {/* Student Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label htmlFor="enquiry-student-name" className="flex flex-col gap-1.5 text-[14px] font-semibold text-foreground">
            Student's name *
            <input 
              id="enquiry-student-name"
              name="studentName"
              type="text"
              autoComplete="section-student name"
              ref={(element) => { fieldRefs.current.studentName = element; }}
              className="rounded-[10px] border border-input bg-card px-3.5 py-2.5 text-[16px] font-normal text-foreground placeholder:text-muted-foreground focus:border-foreground outline-none transition-colors"
              placeholder="First name"
              value={form.studentName}
              onChange={e => update("studentName", e.target.value)}
              onBlur={() => markTouched("studentName")}
              aria-invalid={showError("studentName")}
              aria-describedby={showError("studentName") ? "enquiry-student-name-error" : undefined}
              data-testid="input-student-name"
            />
            {showError("studentName") && <span id="enquiry-student-name-error" className="font-normal text-destructive" role="alert">{errors.studentName}</span>}
          </label>
          <label htmlFor="enquiry-student-age" className="flex flex-col gap-1.5 text-[14px] font-semibold text-foreground">
            Student's age *
            <span className="relative flex items-center">
              <select
                id="enquiry-student-age"
                name="studentAge"
                ref={(element) => { fieldRefs.current.studentAge = element; }}
                className="rounded-[10px] border border-input bg-card px-3.5 py-2.5 text-[16px] font-normal text-foreground placeholder:text-muted-foreground focus:border-foreground outline-none transition-colors appearance-none w-full pr-12"
                value={form.studentAge}
                onChange={e => update("studentAge", e.target.value)}
                onBlur={() => markTouched("studentAge")}
                aria-invalid={showError("studentAge")}
                aria-describedby={showError("studentAge") ? "enquiry-student-age-error" : undefined}
                data-testid="input-student-age"
              >
                <option value="">Select</option>
                <option value="Under 13">Under 13</option>
                <option value="13-15">13–15</option>
                <option value="16-17">16–17</option>
                <option value="18+">18+</option>
              </select>
              <ChevronDown size={18} className="pointer-events-none absolute right-4 text-foreground" aria-hidden="true" />
            </span>
            {showError("studentAge") && <span id="enquiry-student-age-error" className="font-normal text-destructive" role="alert">{errors.studentAge}</span>}
          </label>
        </div>

        <label htmlFor="enquiry-message" className="flex flex-col gap-1.5 text-[14px] font-semibold text-foreground">
          What would you like the tutor to know? *
          <textarea 
            id="enquiry-message"
            name="message"
            autoComplete="off"
            ref={(element) => { fieldRefs.current.message = element; }}
            rows={3}
            className="rounded-[10px] border border-input bg-card px-3.5 py-2.5 text-[16px] font-normal text-foreground placeholder:text-muted-foreground focus:border-foreground outline-none transition-colors resize-none"
            placeholder="A little about what the student is working on, and what support might feel useful..."
            value={form.message}
            onChange={e => update("message", e.target.value)}
            onBlur={() => markTouched("message")}
            aria-invalid={showError("message")}
            aria-describedby={showError("message") ? "enquiry-message-error" : undefined}
            data-testid="input-message"
          />
          {showError("message") && <span id="enquiry-message-error" className="font-normal text-destructive" role="alert">{errors.message}</span>}
        </label>

        {submitError && (
          <p className="rounded-[10px] border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-[14px] text-destructive" role="alert" data-testid="error-enquiry-submit">
            {submitError}
          </p>
        )}

        <p aria-live="polite" role="status" className="sr-only">
          {isSubmitting ? "Submitting your enquiry." : ""}
        </p>

        <div className="mt-2">
          <button 
            type="submit"
            ref={submitButtonRef}
            disabled={isSubmitting || createEnquiry.isPending}
            // In her tint once she's chosen, as her card is: on a phone, where
            // the card isn't shown, it's where her colour comes through. The
            // tints are mid-tones, so the text is dark.
            className={`shrink-0 rounded-full text-[16px] font-semibold px-7 py-3.5 transition-[background-color,filter] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
              chosenTutor ? "text-foreground hover:brightness-95" : "bg-primary text-primary-foreground hover:bg-primary-border"
            }`}
            style={chosenTutor ? { backgroundColor: chosenTutor.tint } : undefined}
            data-testid="button-submit-enquiry"
          >
            {/* Names her once she's chosen; a booking needs her chosen. */}
            {isSubmitting
              ? 'Sending...'
              : !chosenTutor
                ? 'Send enquiry'
                : chosen?.booking
                  ? `Book a place with ${chosenTutor.firstName}`
                  : `Send enquiry to ${chosenTutor.firstName}`}
          </button>
        </div>
      </form>
    </div>
  );
}
