import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";
import { act } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ListedService } from "@/client";

const service: ListedService = {
  id: 1,
  way: "workshop",
  title: "Circle theorems",
  note: null,
  description: null,
  subject: "Maths",
  level: null,
  pricePence: null,
  priceUnit: null,
  minutes: null,
  intake: "accepting",
  maxStudents: null,
  startsAt: "2099-03-04",
  endsAt: null,
  meetings: null,
  schedule: null,
  subjects: ["Maths"],
  tutorName: "Nora Lewis",
  tutorSlug: "nora-lewis",
  tutorTint: "#123456",
  tutorIntake: "accepting",
};
// No subject of its own, so it covers all its Tutor's.
const covering = { ...service, id: 2, title: "Exam clinic", subject: null, subjects: ["Maths", "Physics"], startsAt: "2099-04-04" };
const past = { ...service, id: 3, title: "Unseen poetry", subject: "English", subjects: ["English"], startsAt: "2020-01-04" };

/** What the page shows at this address: its headings, card text and filter options. */
async function open(search: string, upcoming: ListedService[]) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: `http://localhost/whats-on${search}` });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    location: dom.window.location,
    history: dom.window.history,
    addEventListener: dom.window.addEventListener.bind(dom.window),
    removeEventListener: dom.window.removeEventListener.bind(dom.window),
    HTMLElement: dom.window.HTMLElement,
    Node: dom.window.Node,
    Event: dom.window.Event,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: dom.window.navigator });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    const body = url.includes("when=upcoming") ? upcoming : url.includes("when=past") ? [past] : [];
    return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
  };
  const [{ createRoot }, { default: WhatsOn }] = await Promise.all([import("react-dom/client"), import("./WhatsOn")]);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  try {
    await act(async () => {
      root.render(<QueryClientProvider client={queryClient}><WhatsOn /></QueryClientProvider>);
    });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 25)); });
    return {
      text: container.textContent ?? "",
      options: Array.from(container.querySelectorAll("[data-testid=subject-filter] option"), (option) => option.textContent),
    };
  } finally {
    await act(async () => root.unmount());
    queryClient.clear();
    globalThis.fetch = originalFetch;
    dom.window.close();
  }
}

test("offers only subjects with something upcoming, counting a Service with none under each of its Tutor's", async () => {
  const { text, options } = await open("", [service, covering]);
  assert.deepEqual(options, ["All subjects", "Maths", "Physics"]);
  assert.match(text, /March 2099.*Circle theorems.*April 2099.*Exam clinic.*Unseen poetry/);
});

test("a chosen subject hides months with no match, and Past", async () => {
  const { text } = await open("?subject=physics", [service, covering]);
  assert.match(text, /April 2099.*Exam clinic/);
  assert.doesNotMatch(text, /March 2099|Circle theorems|Unseen poetry|Most come round again/);
});

test("an address naming a subject with nothing upcoming shows everything", async () => {
  const { text } = await open("?subject=english", [service, covering]);
  assert.match(text, /Circle theorems.*Exam clinic.*Unseen poetry/);
});

test("there is no filter until there are two subjects", async () => {
  assert.deepEqual((await open("", [service])).options, []);
});
