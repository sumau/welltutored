import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";
import { act } from "react";
import type { Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Service, Tutor, TutorProfile } from "@/client";

const alice: Tutor = {
  id: 1,
  slug: "alice-smith",
  name: "Alice Smith",
  firstName: "Alice",
  lastName: "Smith",
  initials: "AS",
  subject: "English",
  profileSummary: "A supportive English tutor.",
  university: "University of Oxford",
  qualification: "BA English",
  experience: "",
  education: "",
  teachingIntro: "Clear explanations and practical guidance.",
  teachingPoints: [{ title: "Clarity", body: "Lessons are structured around the student's goals." }],
  availability: "Weekday evenings after 4pm",
  intake: "accepting",
  tint: "#123456",
  resources: [],
};
const bea: Tutor = { ...alice, id: 2, slug: "bea-jones", name: "Bea Jones", firstName: "Bea", lastName: "Jones" };

const oneToOne: Service = {
  id: 7,
  way: "one-to-one",
  title: null,
  note: null,
  description: null,
  subject: "English",
  level: "GCSE",
  pricePence: 4500,
  priceUnit: "per-lesson",
  minutes: 60,
  intake: "accepting",
  maxStudents: null,
  startsAt: null,
  endsAt: null,
  meetings: null,
  schedule: null,
};
const workshop: Service = { ...oneToOne, id: 8, way: "workshop", title: "Essay writing", startsAt: "2099-03-07", schedule: "10:00–12:00", description: "We plan an essay together.\n\nThen you write one." };
const fullPair: Service = { ...oneToOne, id: 9, way: "pair", intake: "full" };
const aliceProfile: TutorProfile = { ...alice, services: [oneToOne, workshop, fullPair], pastServices: [] };
const ways = [
  { way: "one-to-one" as const, label: "One-to-one", plural: "One-to-one lessons", short: "", description: "", tutors: [] },
  { way: "workshop" as const, label: "Workshop", plural: "Workshops", short: "", description: "", tutors: [] },
  { way: "pair" as const, label: "Pair", plural: "Pair lessons", short: "", description: "", tutors: [] },
];

function respond(url: string) {
  const path = new URL(url, "http://localhost").pathname;
  const body =
    path === "/api/tutors/alice-smith" ? aliceProfile
    : path === "/api/tutors/bea-jones" ? { ...bea, services: [], pastServices: [] }
    : path === "/api/ways-to-learn" ? ways
    : [alice, bea];
  return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
}

type RenderedEnquiry = {
  container: HTMLDivElement;
  root: Root;
  queryClient: QueryClient;
  dom: JSDOM;
  originalFetch: typeof globalThis.fetch;
};

function installDom(url: string) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url });
  // wouter hears a link change through events it adds to history's methods,
  // but only on the window there when it loads. Each test gets its own.
  for (const type of ["pushState", "replaceState"] as const) {
    const original = dom.window.history[type].bind(dom.window.history);
    dom.window.history[type] = (...args: Parameters<History["pushState"]>) => {
      original(...args);
      dom.window.dispatchEvent(new dom.window.Event(type));
    };
  }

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

  return dom;
}

async function renderEnquiry(url: string): Promise<RenderedEnquiry> {
  const dom = installDom(url);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => respond(String(input instanceof Request ? input.url : input));
  const [{ createRoot }, { default: Enquiry }] = await Promise.all([
    import("react-dom/client"),
    import("./Enquiry"),
  ]);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <Enquiry />
      </QueryClientProvider>,
    );
  });
  await settle();

  return { container, root, queryClient, dom, originalFetch };
}

async function settle() {
  for (let round = 0; round < 3; round += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
}

async function cleanupEnquiry({ container, root, queryClient, dom, originalFetch }: RenderedEnquiry) {
  await act(async () => {
    root.unmount();
  });
  queryClient.clear();
  globalThis.fetch = originalFetch;
  container.remove();
  dom.window.close();
}

async function chooseTutor(container: HTMLDivElement, slug: string) {
  const select = container.querySelector<HTMLSelectElement>("#enquiry-tutor")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(select, slug);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await settle();
}

function visibleTitle(container: HTMLDivElement) {
  return Array.from(container.querySelectorAll("[data-testid=enquiry-title] span"))
    .find((span) => !span.classList.contains("invisible"))?.textContent;
}

async function chooseWay(container: HTMLDivElement, id: number | "not-sure") {
  await act(async () => {
    container.querySelector<HTMLInputElement>(`#enquiry-way-${id}`)!.click();
  });
  await settle();
}

test("choosing a tutor rewrites the link in place and names her under the title, linked to her profile", async () => {
  const rendered = await renderEnquiry("http://localhost/enquire?tutor=alice-smith");
  try {
    const historyLength = history.length;

    assert.equal(rendered.container.querySelector<HTMLSelectElement>("#enquiry-tutor")?.value, "alice-smith");
    assert.match(rendered.container.textContent ?? "", /Alice reads every enquiry/);
    const tutorLink = () => rendered.container.querySelector<HTMLAnchorElement>("[data-testid=enquiry-tutor-link]");
    assert.equal(tutorLink()?.textContent, "Alice");
    assert.equal(tutorLink()?.getAttribute("href"), "/tutors/alice-smith");

    await chooseTutor(rendered.container, "bea-jones");
    assert.equal(location.pathname + location.search, "/enquire?tutor=bea-jones");
    assert.match(rendered.container.textContent ?? "", /Bea reads every enquiry/);
    assert.equal(tutorLink()?.getAttribute("href"), "/tutors/bea-jones");

    await chooseTutor(rendered.container, "");
    assert.equal(location.pathname + location.search, "/enquire");
    assert.match(rendered.container.textContent ?? "", /The tutor reads every enquiry/);
    assert.equal(tutorLink(), null);

    // Replaced, not pushed: Back still leaves the page.
    assert.equal(history.length, historyLength);
  } finally {
    await cleanupEnquiry(rendered);
  }
});

test("a link naming no tutor who can be chosen is cleared", async () => {
  const rendered = await renderEnquiry("http://localhost/enquire?tutor=nobody");
  try {
    assert.equal(location.pathname + location.search, "/enquire");
    assert.equal(rendered.container.querySelector<HTMLSelectElement>("#enquiry-tutor")?.value, "");
  } finally {
    await cleanupEnquiry(rendered);
  }
});

test("the safeguarding note under the title opens the Safeguarding dialog", async () => {
  const rendered = await renderEnquiry("http://localhost/enquire");
  const { onOpenPolicy } = await import("@/lib/policy-dialog");
  const opened: string[] = [];
  const stopListening = onOpenPolicy((policy) => opened.push(policy));

  try {
    await act(async () => {
      rendered.container.querySelector<HTMLButtonElement>("[data-testid=safeguarding-link]")!.click();
    });
    assert.deepEqual(opened, ["safeguarding"]);
  } finally {
    stopListening();
    await cleanupEnquiry(rendered);
  }
});

test("her open Services are listed; full ones are left out", async () => {
  const rendered = await renderEnquiry("http://localhost/enquire?tutor=alice-smith");
  try {
    const labels = Array.from(rendered.container.querySelectorAll("[data-testid=enquiry-how-to-learn] label"))
      .map((label) => label.textContent);
    assert.deepEqual(labels, ["One-to-one · GCSE English", "Workshop · GCSE English · Sat 7 Mar", "Not sure yet"]);
  } finally {
    await cleanupEnquiry(rendered);
  }
});

test("arriving from Book a place starts with the workshop chosen and its tile shown, on a phone too", async () => {
  const rendered = await renderEnquiry("http://localhost/enquire?tutor=alice-smith&service=8");
  try {
    const { container } = rendered;
    assert.equal(container.querySelector<HTMLInputElement>("#enquiry-way-8")?.checked, true);
    assert.equal(visibleTitle(container), "Book a place");
    assert.match(container.textContent ?? "", /Alice will email you to confirm your place/);
    const summary = container.querySelector("[data-testid=service-card-8]")!.parentElement!;
    assert.equal(summary.classList.contains("hidden"), false);
    assert.equal(container.querySelector("[data-testid=enquiry-tutor-card]"), null);
  } finally {
    await cleanupEnquiry(rendered);
  }
});

test("a Service's long description sits under the tile behind a closed toggle; none without one", async () => {
  const rendered = await renderEnquiry("http://localhost/enquire?tutor=alice-smith&service=8");
  try {
    const { container } = rendered;
    const details = container.querySelector<HTMLDetailsElement>("[data-testid=enquiry-service-description]")!;
    assert.equal(details.open, false);
    assert.equal(details.querySelector("summary")?.textContent, "What happens on the day");
    assert.deepEqual(Array.from(details.querySelectorAll("p")).map((p) => p.textContent), ["We plan an essay together.", "Then you write one."]);

    await chooseWay(container, 7);
    assert.ok(container.querySelector("[data-testid=service-card-7]"));
    assert.equal(container.querySelector("[data-testid=enquiry-service-description]"), null);
  } finally {
    await cleanupEnquiry(rendered);
  }
});

test("choosing on the form keeps what's typed, follows in the link and title, and adds no tile on a phone", async () => {
  const rendered = await renderEnquiry("http://localhost/enquire?tutor=alice-smith");
  try {
    const { container } = rendered;
    const historyLength = history.length;
    const name = container.querySelector<HTMLInputElement>("#enquiry-parent-name")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(name, "Eleanor James");
      name.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await chooseWay(container, 8);
    assert.equal(location.search, "?tutor=alice-smith&service=8");
    assert.equal(visibleTitle(container), "Book a place");
    assert.equal(container.querySelector<HTMLInputElement>("#enquiry-parent-name")?.value, "Eleanor James");
    const summary = container.querySelector("[data-testid=service-card-8]")!.parentElement!;
    assert.equal(summary.classList.contains("hidden"), true);
    assert.equal(summary.classList.contains("lg:flex"), true);

    await chooseWay(container, "not-sure");
    assert.equal(location.search, "?tutor=alice-smith");
    assert.equal(visibleTitle(container), "Make an enquiry");
    assert.equal(container.querySelector("[data-testid^=service-card-]"), null);
    assert.equal(history.length, historyLength);
  } finally {
    await cleanupEnquiry(rendered);
  }
});

test("a link to a Service that isn't open falls back to Not sure yet", async () => {
  const rendered = await renderEnquiry("http://localhost/enquire?tutor=alice-smith&service=9");
  try {
    assert.equal(location.search, "?tutor=alice-smith");
    assert.equal(rendered.container.querySelector<HTMLInputElement>("#enquiry-way-not-sure")?.checked, true);
    assert.equal(visibleTitle(rendered.container), "Make an enquiry");
  } finally {
    await cleanupEnquiry(rendered);
  }
});

test("changing the tutor drops the Service from the link", async () => {
  const rendered = await renderEnquiry("http://localhost/enquire?tutor=alice-smith&service=7");
  try {
    await chooseTutor(rendered.container, "bea-jones");
    assert.equal(location.search, "?tutor=bea-jones");
    // Bea has no open Services, so the field is hidden.
    assert.equal(rendered.container.querySelector("[data-testid=enquiry-how-to-learn]"), null);
  } finally {
    await cleanupEnquiry(rendered);
  }
});
