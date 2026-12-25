import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";
import { act } from "react";
import type { Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route } from "wouter";
import {
  getGetWorkspaceSessionQueryKey,
  getListSubjectsQueryKey,
  getListWaysToLearnQueryKey,
  getListWorkspaceServicesQueryKey,
  type WayToLearnInfo,
  type WorkspaceService,
  type WorkspaceSession,
} from "@/client";
import { makeService } from "@/lib/sample-records";

const session = {
  id: 7,
  role: "tutor",
  email: "maya@example.com",
  displayName: "Maya Shah",
  availableTutorAccents: [],
  tutor: { id: 2, slug: "maya-shah", firstName: "Maya", subjects: ["Biology", "Chemistry"] },
} as unknown as WorkspaceSession;

const ways: WayToLearnInfo[] = [
  {
    way: "one-to-one",
    label: "One-to-one",
    plural: "One-to-one lessons",
    short: "Just you and her.",
    description: "",
    tutors: [],
  },
  {
    way: "workshop",
    label: "Workshop",
    plural: "Workshops",
    short: "One session on one topic.",
    description: "",
    tutors: [],
  },
];

const workshop: WorkspaceService = makeService({
  id: 4,
  way: "workshop",
  title: "Essay writing",
  note: "Planning and timing.",
  subject: "English",
  level: "GCSE",
  pricePence: 2000,
  priceUnit: "total",
  minutes: 90,
  intake: "limited",
  maxStudents: 6,
  startsAt: "2027-01-12",
  ended: false,
});

type Rendered = { container: HTMLDivElement; root: Root; queryClient: QueryClient; dom: JSDOM };

function installDom(url: string) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url,
    pretendToBeVisual: true,
  });
  for (const name of Object.getOwnPropertyNames(dom.window)) {
    if (/^[A-Z]/.test(name) && !(name in globalThis)) {
      Object.assign(globalThis, {
        [name]: (dom.window as unknown as Record<string, unknown>)[name],
      });
    }
  }
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    location: dom.window.location,
    history: dom.window.history,
    addEventListener: dom.window.addEventListener.bind(dom.window),
    removeEventListener: dom.window.removeEventListener.bind(dom.window),
    dispatchEvent: dom.window.dispatchEvent.bind(dom.window),
    Event: dom.window.Event,
    getComputedStyle: dom.window.getComputedStyle,
    requestAnimationFrame: dom.window.requestAnimationFrame,
    cancelAnimationFrame: dom.window.cancelAnimationFrame,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: dom.window.navigator,
  });
  return dom;
}

async function renderEditor(
  url: string,
  services: WorkspaceService[] = [workshop],
): Promise<Rendered> {
  const dom = installDom(url);
  const [{ createRoot }, { default: WorkspaceServiceEditor }] = await Promise.all([
    import("react-dom/client"),
    import("./ServiceEditor"),
  ]);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false, staleTime: Infinity } },
  });
  queryClient.setQueryData(getGetWorkspaceSessionQueryKey(), session);
  queryClient.setQueryData(getListWaysToLearnQueryKey(), ways);
  queryClient.setQueryData(getListSubjectsQueryKey(), ["Biology", "Chemistry", "English"]);
  queryClient.setQueryData(getListWorkspaceServicesQueryKey(), services);

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        {/* As in the app, so an edit link gives the editor its id. */}
        <Route path="/workspace/services/:id">
          <WorkspaceServiceEditor />
        </Route>
      </QueryClientProvider>,
    );
  });
  return { container, root, queryClient, dom };
}

async function cleanup({ container, root, queryClient, dom }: Rendered) {
  await act(async () => root.unmount());
  queryClient.clear();
  container.remove();
  dom.window.close();
}

function captureRequests(services: WorkspaceService[] = [workshop]) {
  const original = globalThis.fetch;
  const requests: { method: string; url: string; body: Record<string, unknown> }[] = [];
  globalThis.fetch = async (input, init) => {
    const method = init?.method ?? "GET";
    if (method === "GET") {
      return new Response(JSON.stringify(services), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    requests.push({ method, url: String(input), body });
    return new Response(JSON.stringify({ ...workshop, ...body, id: 9, ended: false }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  };
  return {
    requests,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

function input(container: HTMLElement, name: string) {
  const element = container.querySelector<HTMLInputElement>(`[name="${name}"]`);
  assert(element, `Expected a ${name} field`);
  return element;
}

async function submit(container: HTMLElement) {
  await act(async () => {
    container
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

test("a new Service saves as an undated one-to-one, 60 minutes, Places available", async () => {
  const { requests, restore } = captureRequests();
  const rendered = await renderEditor("http://localhost/workspace/services/new");
  try {
    assert.equal(input(rendered.container, "dated").checked, false);
    assert.equal(rendered.container.querySelector('[name="startsAt"]'), null);

    await submit(rendered.container);

    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].url, "/api/workspace/services");
    assert.equal(requests[0].body.way, "one-to-one");
    assert.equal(requests[0].body.minutes, 60);
    assert.equal(requests[0].body.intake, "accepting");
    assert.equal(requests[0].body.startsAt, null);
  } finally {
    restore();
    await cleanup(rendered);
  }
});

test("Duplicate opens a copy with the dates cleared, still on set dates, and won't save without a start", async () => {
  const { requests, restore } = captureRequests();
  const rendered = await renderEditor("http://localhost/workspace/services/new?from=4");
  try {
    assert.equal(input(rendered.container, "title").value, "Essay writing");
    assert.equal(input(rendered.container, "price").value, "20");
    assert.equal(input(rendered.container, "dated").checked, true);
    assert.equal(input(rendered.container, "startsAt").value, "");
    assert.match(rendered.container.textContent ?? "", /Copy of Essay writing/);

    await submit(rendered.container);

    assert.equal(requests.length, 0);
    assert.match(
      rendered.container.textContent ?? "",
      /Add a start, or untick "Runs on set dates"/,
    );
  } finally {
    restore();
    await cleanup(rendered);
  }
});

test("the long description is hidden for now, and saving keeps one already written", async () => {
  const written = { ...workshop, description: "We plan an essay together." };
  const { requests, restore } = captureRequests([written]);
  const rendered = await renderEditor("http://localhost/workspace/services/4", [written]);
  try {
    assert.equal(input(rendered.container, "title").value, "Essay writing");
    assert.equal(rendered.container.querySelector('[name="description"]'), null);
    assert.doesNotMatch(rendered.container.textContent ?? "", /Long description/);

    await submit(rendered.container);

    assert.equal(requests.length, 1);
    assert.equal(requests[0].body.description, "We plan an essay together.");
  } finally {
    restore();
    await cleanup(rendered);
  }
});

test("a Service with no subject says it covers all of hers, and saves it empty", async () => {
  const anySubject = { ...workshop, subject: null };
  const { requests, restore } = captureRequests([anySubject]);
  const rendered = await renderEditor("http://localhost/workspace/services/4", [anySubject]);
  try {
    const trigger = rendered.container.querySelector('[data-testid="service-subject"]');
    assert.equal(trigger?.textContent, "All my subjects (Biology & Chemistry)");
    assert.match(rendered.container.textContent ?? "", /under each of your subjects/);

    await submit(rendered.container);

    assert.equal(requests[0].body.subject, null);
  } finally {
    restore();
    await cleanup(rendered);
  }
});

test("a Service about one subject keeps it, even one that isn't hers", async () => {
  const { requests, restore } = captureRequests();
  const rendered = await renderEditor("http://localhost/workspace/services/4");
  try {
    assert.equal(
      rendered.container.querySelector('[data-testid="service-subject"]')?.textContent,
      "English",
    );
    assert.doesNotMatch(rendered.container.textContent ?? "", /under each of your subjects/);
    await submit(rendered.container);
    assert.equal(requests[0].body.subject, "English");
  } finally {
    restore();
    await cleanup(rendered);
  }
});
