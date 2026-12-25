import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";
import { act } from "react";
import type { Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { makeTutor } from "@/lib/sample-records";

const tutor = makeTutor({});

type RenderedForm = {
  container: HTMLDivElement;
  root: Root;
  queryClient: QueryClient;
  dom: JSDOM;
};

// By default the tutor is chosen, as when /enquire is opened from her profile.
type RenderFormOptions = {
  initialTutorSlug?: string;
  initialServiceId?: number;
  options?: import("./EnquiryForm").ServiceOption[];
  onDirtyChange?: (dirty: boolean) => void;
  onChoiceChange?: (tutorSlug: string, serviceId: number) => void;
};

function installDom() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost/",
  });

  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    location: dom.window.location,
    history: dom.window.history,
    addEventListener: dom.window.addEventListener.bind(dom.window),
    removeEventListener: dom.window.removeEventListener.bind(dom.window),
    dispatchEvent: dom.window.dispatchEvent.bind(dom.window),
    HTMLElement: dom.window.HTMLElement,
    HTMLInputElement: dom.window.HTMLInputElement,
    HTMLSelectElement: dom.window.HTMLSelectElement,
    HTMLTextAreaElement: dom.window.HTMLTextAreaElement,
    Node: dom.window.Node,
    Event: dom.window.Event,
    KeyboardEvent: dom.window.KeyboardEvent,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: dom.window.navigator,
  });
  Object.defineProperty(dom.window.HTMLElement.prototype, "attachEvent", {
    configurable: true,
    value: () => undefined,
  });
  Object.defineProperty(dom.window.HTMLElement.prototype, "detachEvent", {
    configurable: true,
    value: () => undefined,
  });

  return dom;
}

async function renderForm(options: RenderFormOptions = {}): Promise<RenderedForm> {
  const dom = installDom();
  const [{ createRoot }, { EnquiryForm }] = await Promise.all([
    import("react-dom/client"),
    import("./EnquiryForm"),
  ]);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <EnquiryForm
          tutors={[tutor]}
          initialTutorSlug={options.initialTutorSlug ?? tutor.slug}
          initialServiceId={options.initialServiceId}
          tutorServices={
            options.options ? { tutorSlug: tutor.slug, options: options.options } : undefined
          }
          onDirtyChange={options.onDirtyChange}
          onChoiceChange={options.onChoiceChange}
        />
      </QueryClientProvider>,
    );
  });

  return { container, root, queryClient, dom };
}

async function cleanupForm({ container, root, queryClient, dom }: RenderedForm) {
  await act(async () => {
    root.unmount();
  });
  queryClient.clear();
  container.remove();
  dom.window.close();
}

function submitForm(form: HTMLFormElement) {
  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}

function submitWithKeyboard(form: HTMLFormElement, button: HTMLButtonElement) {
  button.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Enter",
      code: "Enter",
      bubbles: true,
    }),
  );
  form.requestSubmit(button);
}

function activateButtonWithKeyboard(button: HTMLButtonElement, key: "Enter" | " ") {
  button.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      code: key === "Enter" ? "Enter" : "Space",
      bubbles: true,
    }),
  );
  button.click();
}

function tabToNext(current: HTMLElement, next: HTMLElement) {
  current.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Tab",
      code: "Tab",
      bubbles: true,
    }),
  );
  next.focus();
}

function setFieldValue(
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string,
) {
  const prototype =
    element instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : element instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  const valueSetter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  valueSetter?.call(element, value);
  element.dispatchEvent(
    new Event(element instanceof HTMLSelectElement ? "change" : "input", {
      bubbles: true,
    }),
  );
}

function fillCompleteForm(container: HTMLDivElement, overrides: Record<string, string> = {}) {
  const values = {
    name: "Eleanor James",
    email: "eleanor@example.com",
    studentName: "Maya",
    studentAge: "13-15",
    message: "Maya would benefit from essay planning support.",
    ...overrides,
  };

  setFieldValue(container.querySelector("#enquiry-parent-name")!, values.name);
  setFieldValue(container.querySelector("#enquiry-parent-email")!, values.email);
  setFieldValue(container.querySelector("#enquiry-student-name")!, values.studentName);
  setFieldValue(container.querySelector("#enquiry-student-age")!, values.studentAge);
  setFieldValue(container.querySelector("#enquiry-message")!, values.message);
}

test("empty submission focuses the first invalid field and exposes its error", async () => {
  const rendered = await renderForm({ initialTutorSlug: "" });
  const form = rendered.container.querySelector<HTMLFormElement>("[data-testid=enquiry-form]")!;
  const tutor = rendered.container.querySelector<HTMLSelectElement>("#enquiry-tutor")!;

  const submitButton = rendered.container.querySelector<HTMLButtonElement>(
    "[data-testid=button-submit-enquiry]",
  )!;
  assert.equal(submitButton.disabled, false);

  await act(async () => {
    submitForm(form);
  });

  assert.equal(document.activeElement, tutor);
  assert.equal(tutor.getAttribute("aria-invalid"), "true");
  assert.equal(tutor.getAttribute("aria-describedby"), "enquiry-tutor-error");

  const error = rendered.container.querySelector("#enquiry-tutor-error")!;
  assert.equal(error.getAttribute("role"), "alert");
  assert.equal(error.textContent, "Choose a tutor.");

  await cleanupForm(rendered);
});

test("invalid email and short message errors are announced and tied to their fields", async () => {
  const rendered = await renderForm();
  const form = rendered.container.querySelector<HTMLFormElement>("[data-testid=enquiry-form]")!;

  await act(async () => {
    fillCompleteForm(rendered.container, {
      email: "not-an-email",
      message: "Too short",
    });
    submitForm(form);
  });

  const email = rendered.container.querySelector<HTMLInputElement>("#enquiry-parent-email")!;
  const emailError = rendered.container.querySelector("#enquiry-parent-email-error")!;
  const message = rendered.container.querySelector<HTMLTextAreaElement>("#enquiry-message")!;
  const messageError = rendered.container.querySelector("#enquiry-message-error")!;

  assert.equal(email.getAttribute("aria-invalid"), "true");
  assert.equal(email.getAttribute("aria-describedby"), "enquiry-parent-email-error");
  assert.equal(emailError.getAttribute("role"), "alert");
  assert.equal(emailError.textContent, "Enter a valid email address.");
  assert.equal(message.getAttribute("aria-invalid"), "true");
  assert.equal(message.getAttribute("aria-describedby"), "enquiry-message-error");
  assert.equal(messageError.getAttribute("role"), "alert");
  assert.equal(
    messageError.textContent,
    "Use at least 10 characters so the tutor has useful context.",
  );

  await cleanupForm(rendered);
});

test("keyboard users can complete an enquiry, recover validation focus, and reach the success receipt", async () => {
  const rendered = await renderForm({ initialTutorSlug: "" });
  const form = rendered.container.querySelector<HTMLFormElement>("[data-testid=enquiry-form]")!;
  const controls = Array.from(
    form.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement
    >("input, select, textarea, button[type=submit]"),
  );
  const expectedIds = [
    "enquiry-tutor",
    "enquiry-parent-name",
    "enquiry-parent-email",
    "enquiry-student-name",
    "enquiry-student-age",
    "enquiry-message",
    "button-submit-enquiry",
  ];

  assert.deepEqual(
    controls.map((control) => control.id || control.dataset.testid),
    expectedIds,
  );

  const values = [
    "alice-smith",
    "Eleanor James",
    "eleanor@example.com",
    "Maya",
    "13-15",
    "Maya would benefit from essay planning support.",
  ];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        id: 42,
        tutorName: "Alice Smith",
        receivedAt: "2026-09-19T12:00:00.000Z",
        deliveryStatus: "delivered",
        message: "Enquiry sent to Alice Smith.",
      }),
      {
        status: 201,
        headers: { "content-type": "application/json" },
      },
    );

  try {
    for (let index = 0; index < controls.length - 1; index += 1) {
      const control = controls[index];
      await act(async () => {
        if (index === 0) {
          control.focus();
        } else {
          tabToNext(controls[index - 1], control);
        }
        setFieldValue(
          control as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
          values[index],
        );
      });
      assert.equal(document.activeElement, control);
    }

    const email = rendered.container.querySelector<HTMLInputElement>("#enquiry-parent-email")!;
    await act(async () => {
      setFieldValue(email, "not-an-email");
      submitForm(form);
    });
    assert.equal(document.activeElement, email);
    assert.equal(email.getAttribute("aria-invalid"), "true");
    assert.equal(email.getAttribute("aria-describedby"), "enquiry-parent-email-error");

    const studentName =
      rendered.container.querySelector<HTMLInputElement>("#enquiry-student-name")!;
    await act(async () => {
      setFieldValue(email, "eleanor@example.com");
      tabToNext(email, studentName);
    });
    assert.equal(document.activeElement, studentName);

    const controlsAfterRecovery = Array.from(
      form.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement
      >("input, select, textarea, button[type=submit]"),
    );
    for (let index = 4; index < controlsAfterRecovery.length - 1; index += 1) {
      const control = controlsAfterRecovery[index];
      await act(async () => {
        tabToNext(controlsAfterRecovery[index - 1], control);
      });
      assert.equal(document.activeElement, control);
    }

    const submitButton = rendered.container.querySelector<HTMLButtonElement>(
      "[data-testid=button-submit-enquiry]",
    )!;
    assert.equal(submitButton.disabled, false);
    await act(async () => {
      tabToNext(controlsAfterRecovery[5], submitButton);
      submitWithKeyboard(form, submitButton);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const receipt = rendered.container.querySelector<HTMLDivElement>(
      "[data-testid=enquiry-success]",
    )!;
    assert.equal(document.activeElement, receipt);
    assert.equal(receipt.getAttribute("role"), "status");
    assert.equal(receipt.getAttribute("aria-live"), "polite");
    assert.equal(receipt.querySelector("h2")?.textContent?.trim(), "Enquiry sent to Alice");
    assert.match(
      receipt.textContent ?? "",
      /She'll reply by email to eleanor@example\.com\. You don't need to do anything else\./,
    );
    const backToProfile = receipt.querySelector<HTMLAnchorElement>(
      "[data-testid=enquiry-back-to-profile]",
    );
    assert.equal(backToProfile?.getAttribute("href"), "/tutors/alice-smith");
    assert.match(backToProfile?.textContent ?? "", /Back to Alice's profile/);

    const resetButton = rendered.container.querySelector<HTMLButtonElement>(
      "[data-testid=enquiry-reset]",
    )!;
    await act(async () => {
      tabToNext(receipt, resetButton);
    });
    assert.equal(document.activeElement, resetButton);

    await act(async () => {
      activateButtonWithKeyboard(resetButton, "Enter");
    });
    assert.equal(rendered.container.querySelector("[data-testid=enquiry-success]"), null);
    assert.equal(document.activeElement, rendered.container.querySelector("#enquiry-tutor"));
  } finally {
    globalThis.fetch = originalFetch;
    await cleanupForm(rendered);
  }
});

test("repeated Enter presses send one enquiry while the request is pending", async () => {
  const rendered = await renderForm();
  const form = rendered.container.querySelector<HTMLFormElement>("[data-testid=enquiry-form]")!;
  const submitButton = rendered.container.querySelector<HTMLButtonElement>(
    "[data-testid=button-submit-enquiry]",
  )!;
  const originalFetch = globalThis.fetch;
  let requestCount = 0;
  let resolveFetch: ((response: Response) => void) | undefined;

  globalThis.fetch = async () => {
    requestCount += 1;
    return new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
  };

  try {
    await act(async () => {
      fillCompleteForm(rendered.container);
    });

    await act(async () => {
      submitButton.focus();
      submitWithKeyboard(form, submitButton);
      submitWithKeyboard(form, submitButton);
    });

    assert.equal(requestCount, 1);
    assert.equal(submitButton.disabled, true);
    assert.equal(submitButton.textContent?.includes("Sending..."), true);

    await act(async () => {
      resolveFetch?.(
        new Response(
          JSON.stringify({
            id: 42,
            tutorName: "Alice Smith",
            receivedAt: "2026-09-19T12:00:00.000Z",
            deliveryStatus: "delivered",
            message: "Enquiry sent to Alice Smith.",
          }),
          {
            status: 201,
            headers: { "content-type": "application/json" },
          },
        ),
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    assert.equal(rendered.container.querySelector("[data-testid=enquiry-success]") !== null, true);
    assert.equal(requestCount, 1);
  } finally {
    globalThis.fetch = originalFetch;
    await cleanupForm(rendered);
  }
});

test("a failed submission keeps an announced form error and a successful retry focuses the receipt", async () => {
  const rendered = await renderForm();
  const form = rendered.container.querySelector<HTMLFormElement>("[data-testid=enquiry-form]")!;
  const submitButton = rendered.container.querySelector<HTMLButtonElement>(
    "[data-testid=button-submit-enquiry]",
  )!;
  const originalFetch = globalThis.fetch;
  let requestCount = 0;

  globalThis.fetch = async () => {
    requestCount += 1;

    if (requestCount === 1) {
      return new Response(JSON.stringify({ message: "The enquiry could not be recorded." }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        id: 42,
        tutorName: "Alice Smith",
        receivedAt: "2026-09-19T12:00:00.000Z",
        deliveryStatus: "delivered",
        message: "Enquiry sent to Alice Smith.",
      }),
      {
        status: 201,
        headers: { "content-type": "application/json" },
      },
    );
  };

  try {
    await act(async () => {
      fillCompleteForm(rendered.container);
    });

    await act(async () => {
      submitButton.focus();
      submitWithKeyboard(form, submitButton);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const submitError = rendered.container.querySelector("[data-testid=error-enquiry-submit]")!;
    assert.equal(submitError.getAttribute("role"), "alert");
    assert.equal(
      submitError.textContent,
      "We could not record your enquiry. Please check the details and try again.",
    );
    assert.equal(form.contains(submitError), true);
    assert.equal(rendered.container.querySelector("[data-testid=enquiry-success]"), null);
    assert.equal(document.activeElement, submitButton);
    assert.equal(
      rendered.container.querySelector<HTMLInputElement>("#enquiry-parent-name")?.value,
      "Eleanor James",
    );
    assert.equal(
      rendered.container.querySelector<HTMLInputElement>("#enquiry-parent-email")?.value,
      "eleanor@example.com",
    );
    assert.equal(
      rendered.container.querySelector<HTMLInputElement>("#enquiry-student-name")?.value,
      "Maya",
    );
    assert.equal(
      rendered.container.querySelector<HTMLSelectElement>("#enquiry-student-age")?.value,
      "13-15",
    );
    assert.equal(
      rendered.container.querySelector<HTMLTextAreaElement>("#enquiry-message")?.value,
      "Maya would benefit from essay planning support.",
    );

    await act(async () => {
      submitWithKeyboard(form, submitButton);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const receipt = rendered.container.querySelector("[data-testid=enquiry-success]")!;
    assert.equal(requestCount, 2);
    assert.equal(document.activeElement, receipt);
    assert.equal(receipt.getAttribute("role"), "status");
    assert.equal(receipt.getAttribute("aria-live"), "polite");
    assert.equal(receipt.querySelector("h2")?.textContent?.trim(), "Enquiry sent to Alice");
    assert.match(
      receipt.textContent ?? "",
      /She'll reply by email to eleanor@example\.com\. You don't need to do anything else\./,
    );
  } finally {
    globalThis.fetch = originalFetch;
    await cleanupForm(rendered);
  }
});

test("a dropped connection keeps the enquiry details and supports a keyboard retry", async () => {
  const rendered = await renderForm();
  const form = rendered.container.querySelector<HTMLFormElement>("[data-testid=enquiry-form]")!;
  const submitButton = rendered.container.querySelector<HTMLButtonElement>(
    "[data-testid=button-submit-enquiry]",
  )!;
  const originalFetch = globalThis.fetch;
  let requestCount = 0;

  globalThis.fetch = async () => {
    requestCount += 1;

    if (requestCount === 1) {
      throw new TypeError("The network connection was lost.");
    }

    return new Response(
      JSON.stringify({
        id: 42,
        tutorName: "Alice Smith",
        receivedAt: "2026-09-19T12:00:00.000Z",
        deliveryStatus: "delivered",
        message: "Enquiry sent to Alice Smith.",
      }),
      {
        status: 201,
        headers: { "content-type": "application/json" },
      },
    );
  };

  try {
    await act(async () => {
      fillCompleteForm(rendered.container);
      submitButton.focus();
      submitWithKeyboard(form, submitButton);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const submitError = rendered.container.querySelector("[data-testid=error-enquiry-submit]")!;
    assert.equal(submitError.getAttribute("role"), "alert");
    assert.equal(
      submitError.textContent,
      "We could not record your enquiry. Please check the details and try again.",
    );
    assert.equal(document.activeElement, submitButton);
    assert.equal(
      rendered.container.querySelector<HTMLInputElement>("#enquiry-parent-name")?.value,
      "Eleanor James",
    );
    assert.equal(
      rendered.container.querySelector<HTMLInputElement>("#enquiry-parent-email")?.value,
      "eleanor@example.com",
    );
    assert.equal(
      rendered.container.querySelector<HTMLInputElement>("#enquiry-student-name")?.value,
      "Maya",
    );
    assert.equal(
      rendered.container.querySelector<HTMLSelectElement>("#enquiry-student-age")?.value,
      "13-15",
    );
    assert.equal(
      rendered.container.querySelector<HTMLTextAreaElement>("#enquiry-message")?.value,
      "Maya would benefit from essay planning support.",
    );

    await act(async () => {
      submitWithKeyboard(form, submitButton);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const receipt = rendered.container.querySelector("[data-testid=enquiry-success]")!;
    assert.equal(requestCount, 2);
    assert.equal(document.activeElement, receipt);
    assert.equal(receipt.getAttribute("role"), "status");
    assert.equal(receipt.getAttribute("aria-live"), "polite");
    assert.equal(receipt.querySelector("h2")?.textContent?.trim(), "Enquiry sent to Alice");
  } finally {
    globalThis.fetch = originalFetch;
    await cleanupForm(rendered);
  }
});

test("a receipt shows the same message when delivery failed, since the enquiry is saved", async () => {
  const rendered = await renderForm();
  const form = rendered.container.querySelector<HTMLFormElement>("[data-testid=enquiry-form]")!;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        id: 42,
        tutorName: "Alice Smith",
        receivedAt: "2026-09-19T12:00:00.000Z",
        deliveryStatus: "failed",
        message: "Enquiry sent to Alice Smith.",
      }),
      {
        status: 201,
        headers: { "content-type": "application/json" },
      },
    );

  try {
    await act(async () => {
      fillCompleteForm(rendered.container);
    });

    assert.equal(
      rendered.container.querySelector<HTMLButtonElement>("[data-testid=button-submit-enquiry]")
        ?.disabled,
      false,
    );

    await act(async () => {
      submitForm(form);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const receipt = rendered.container.querySelector("[data-testid=enquiry-success]")!;
    assert.equal(document.activeElement, receipt);
    assert.equal(receipt.getAttribute("role"), "status");
    assert.equal(receipt.getAttribute("aria-live"), "polite");
    assert.equal(receipt.querySelector("h2")?.textContent?.trim(), "Enquiry sent to Alice");
    assert.match(
      receipt.textContent ?? "",
      /She'll reply by email to eleanor@example\.com\. You don't need to do anything else\./,
    );
  } finally {
    globalThis.fetch = originalFetch;
    await cleanupForm(rendered);
  }
});
test("the form reports when something has been typed, so the page can warn before leaving", async () => {
  const reports: boolean[] = [];
  const rendered = await renderForm({ onDirtyChange: (dirty) => reports.push(dirty) });

  try {
    assert.equal(reports.at(-1), false);
    const message = rendered.container.querySelector<HTMLTextAreaElement>("#enquiry-message")!;
    await act(async () => {
      setFieldValue(message, "Help with essays");
    });
    assert.equal(reports.at(-1), true);
    await act(async () => {
      setFieldValue(message, "");
    });
    assert.equal(reports.at(-1), false);
  } finally {
    await cleanupForm(rendered);
  }
});

test("the message starts as a note to the chosen tutor and follows the tutor until edited", async () => {
  const reports: boolean[] = [];
  const rendered = await renderForm({ onDirtyChange: (dirty) => reports.push(dirty) });

  try {
    const message = rendered.container.querySelector<HTMLTextAreaElement>("#enquiry-message")!;
    const tutorSelect = rendered.container.querySelector<HTMLSelectElement>("#enquiry-tutor")!;
    assert.match(message.value, /^Hi Alice,\n/);
    assert.equal(reports.at(-1), false);

    await act(async () => {
      setFieldValue(tutorSelect, "");
    });
    assert.match(message.value, /^Hi there,\n/);

    await act(async () => {
      setFieldValue(message, "Help with essays");
      setFieldValue(tutorSelect, tutor.slug);
    });
    assert.equal(message.value, "Help with essays");
    assert.equal(reports.at(-1), true);
  } finally {
    await cleanupForm(rendered);
  }
});

const oneToOne = {
  id: 7,
  label: "One-to-one · GCSE English",
  message: "Hi Alice,\nI'd like to find out more about one-to-one lessons with you.",
  subjectLevel: "GCSE English",
  booking: false,
};
const workshop = {
  id: 8,
  label: "Workshop · GCSE English · Sat 7 Mar",
  message: "Hi Alice,\nI'd like to book a place on workshops on Saturday 7 March.",
  subjectLevel: "GCSE English",
  booking: true,
};

// Sends the form and returns the body the API was given.
async function submitAndCapture(rendered: RenderedForm) {
  const originalFetch = globalThis.fetch;
  let body: Record<string, string> = {};
  globalThis.fetch = async (_input, init) => {
    body = JSON.parse(String(init?.body));
    return new Response(
      JSON.stringify({
        id: 42,
        tutorName: "Alice Smith",
        receivedAt: "2026-09-19T12:00:00.000Z",
        deliveryStatus: "delivered",
        message: "Sent.",
      }),
      { status: 201, headers: { "content-type": "application/json" } },
    );
  };
  try {
    await act(async () => {
      submitForm(rendered.container.querySelector<HTMLFormElement>("[data-testid=enquiry-form]")!);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
  return body;
}

test("How would you like to learn lists her open Services, then Not sure yet, chosen to start with", async () => {
  const rendered = await renderForm({ options: [oneToOne, workshop] });
  try {
    const { container } = rendered;
    const field = container.querySelector("[data-testid=enquiry-how-to-learn]")!;
    assert.equal(field.querySelector("legend")?.textContent, "How would you like to learn?");
    const radios = Array.from(field.querySelectorAll<HTMLInputElement>("input[type=radio]"));
    assert.deepEqual(
      radios.map((radio) => radio.closest("label")?.textContent),
      ["One-to-one · GCSE English", "Workshop · GCSE English · Sat 7 Mar", "Not sure yet"],
    );
    assert.deepEqual(
      radios.map((radio) => radio.checked),
      [false, false, true],
    );
    // Under the tutor, before the parent's name.
    const ids = Array.from(container.querySelectorAll("input, select, textarea")).map(
      (control) => control.id,
    );
    assert.deepEqual(ids.slice(0, 5), [
      "enquiry-tutor",
      "enquiry-way-7",
      "enquiry-way-8",
      "enquiry-way-not-sure",
      "enquiry-parent-name",
    ]);
  } finally {
    await cleanupForm(rendered);
  }
});

test("the field is hidden with no tutor chosen, and when she has no open Services", async () => {
  const noTutor = await renderForm({ initialTutorSlug: "", options: [oneToOne] });
  try {
    assert.equal(noTutor.container.querySelector("[data-testid=enquiry-how-to-learn]"), null);
  } finally {
    await cleanupForm(noTutor);
  }
  const noServices = await renderForm({ options: [] });
  try {
    assert.equal(noServices.container.querySelector("[data-testid=enquiry-how-to-learn]"), null);
  } finally {
    await cleanupForm(noServices);
  }
});

test("choosing a Service sets the message and the button, both naming her, and isn't an unsaved change", async () => {
  const reports: boolean[] = [];
  const choices: Array<[string, number]> = [];
  const rendered = await renderForm({
    options: [oneToOne, workshop],
    onDirtyChange: (dirty) => reports.push(dirty),
    onChoiceChange: (slug, id) => choices.push([slug, id]),
  });
  try {
    const { container } = rendered;
    const message = container.querySelector<HTMLTextAreaElement>("#enquiry-message")!;
    const button = container.querySelector<HTMLButtonElement>(
      "[data-testid=button-submit-enquiry]",
    )!;

    await act(async () => {
      container.querySelector<HTMLInputElement>("#enquiry-way-8")!.click();
    });
    assert.equal(message.value, workshop.message);
    assert.equal(button.textContent, "Book a place with Alice");
    assert.deepEqual(choices.at(-1), ["alice-smith", 8]);
    assert.equal(reports.at(-1), false);

    await act(async () => {
      container.querySelector<HTMLInputElement>("#enquiry-way-not-sure")!.click();
    });
    assert.match(message.value, /how you work/);
    assert.equal(button.textContent, "Send enquiry to Alice");
    assert.deepEqual(choices.at(-1), ["alice-smith", 0]);

    // An edited message stays as edited.
    await act(async () => {
      setFieldValue(message, "Help with essays, please.");
      container.querySelector<HTMLInputElement>("#enquiry-way-7")!.click();
    });
    assert.equal(message.value, "Help with essays, please.");
  } finally {
    await cleanupForm(rendered);
  }
});

test("a Service in the link starts chosen, with its message", async () => {
  const rendered = await renderForm({ options: [oneToOne, workshop], initialServiceId: 7 });
  try {
    assert.equal(
      rendered.container.querySelector<HTMLInputElement>("#enquiry-way-7")?.checked,
      true,
    );
    assert.equal(
      rendered.container.querySelector<HTMLTextAreaElement>("#enquiry-message")?.value,
      oneToOne.message,
    );
  } finally {
    await cleanupForm(rendered);
  }
});

test("changing the tutor goes back to Not sure yet", async () => {
  const choices: Array<[string, number]> = [];
  const rendered = await renderForm({
    options: [oneToOne],
    initialServiceId: 7,
    onChoiceChange: (slug, id) => choices.push([slug, id]),
  });
  try {
    const select = rendered.container.querySelector<HTMLSelectElement>("#enquiry-tutor")!;
    await act(async () => {
      setFieldValue(select, "");
    });
    assert.deepEqual(choices.at(-1), ["", 0]);
    assert.equal(rendered.container.querySelector("[data-testid=enquiry-how-to-learn]"), null);
    await act(async () => {
      setFieldValue(select, tutor.slug);
    });
    assert.deepEqual(choices.at(-1), ["alice-smith", 0]);
    assert.equal(
      rendered.container.querySelector<HTMLInputElement>("#enquiry-way-not-sure")?.checked,
      true,
    );
    assert.match(
      rendered.container.querySelector<HTMLTextAreaElement>("#enquiry-message")?.value ?? "",
      /how you work/,
    );
  } finally {
    await cleanupForm(rendered);
  }
});

test("the subject and level sent are the Service's, or her subject for Not sure yet", async () => {
  const notSure = await renderForm({ options: [oneToOne] });
  try {
    await act(async () => {
      fillCompleteForm(notSure.container);
    });
    const body = await submitAndCapture(notSure);
    assert.equal(body.subjectLevel, "English");
    assert.equal("serviceId" in body, false);
  } finally {
    await cleanupForm(notSure);
  }

  const booked = await renderForm({ options: [workshop], initialServiceId: 8 });
  try {
    await act(async () => {
      fillCompleteForm(booked.container);
    });
    const body = await submitAndCapture(booked);
    assert.equal(body.subjectLevel, "GCSE English");
    const receipt = booked.container.querySelector("[data-testid=enquiry-success]")!;
    assert.match(
      receipt.textContent ?? "",
      /She'll confirm your place by email to eleanor@example\.com/,
    );
  } finally {
    await cleanupForm(booked);
  }
});
