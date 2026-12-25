import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";
import { act } from "react";
import type { Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { makeTutor } from "@/lib/sample-records";

const tutor = makeTutor({});

type RenderedHome = {
  container: HTMLDivElement;
  root: Root;
  queryClient: QueryClient;
  dom: JSDOM;
  originalFetch: typeof globalThis.fetch;
  scrolls: Array<{ id: string; behavior?: ScrollBehavior }>;
};

function installDom(url: string) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url });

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
    KeyboardEvent: dom.window.KeyboardEvent,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: dom.window.navigator,
  });

  return dom;
}

async function renderHome(
  fetchImplementation: typeof globalThis.fetch,
  url = "http://localhost/",
): Promise<RenderedHome> {
  const dom = installDom(url);
  // jsdom doesn't lay out pages, so it has no scrollIntoView: record the calls.
  const scrolls: RenderedHome["scrolls"] = [];
  dom.window.HTMLElement.prototype.scrollIntoView = function (
    options?: boolean | ScrollIntoViewOptions,
  ) {
    scrolls.push({
      id: this.id,
      behavior: typeof options === "object" ? options.behavior : undefined,
    });
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = fetchImplementation;
  const [{ createRoot }, { default: Home }] = await Promise.all([
    import("react-dom/client"),
    import("./Home"),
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
        <Home />
      </QueryClientProvider>,
    );
  });

  return { container, root, queryClient, dom, originalFetch, scrolls };
}

async function cleanupHome({ container, root, queryClient, dom, originalFetch }: RenderedHome) {
  await act(async () => {
    root.unmount();
  });
  queryClient.clear();
  globalThis.fetch = originalFetch;
  container.remove();
  dom.window.close();
}

test("renders the homepage structure and a localized tutor loading state immediately", async () => {
  let resolveRequest!: (response: Response) => void;
  const request = new Promise<Response>((resolve) => {
    resolveRequest = resolve;
  });
  const rendered = await renderHome(async () => request);

  assert.equal(
    rendered.container.querySelector("[data-testid=hero-title]")?.textContent,
    "Tutors that girls can look up to.",
  );
  assert.ok(rendered.container.querySelector("[data-testid=button-home-enquire]"));
  assert.ok(rendered.container.querySelector("[data-testid=tutor-loading-state]"));
  assert.equal(rendered.container.querySelector("[data-testid=loading-state]"), null);
  const skeletonGrid = rendered.container
    .querySelector("[data-testid=tutor-card-skeleton-2]")
    ?.closest("[aria-hidden]");
  assert.equal(skeletonGrid?.getAttribute("aria-hidden"), "true");
  assert.ok(
    skeletonGrid?.contains(rendered.container.querySelector("[data-testid=tutor-card-skeleton-1]")),
  );

  await act(async () => {
    resolveRequest(new Response("[]", { headers: { "content-type": "application/json" } }));
    await Promise.resolve();
  });
  await cleanupHome(rendered);
});

test("renders tutor cards after the tutor request succeeds without replacing the homepage", async () => {
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify([tutor]), {
        headers: { "content-type": "application/json" },
      }),
  );

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });

  assert.ok(rendered.container.querySelector("[data-testid=hero-title]"));
  assert.ok(rendered.container.querySelector("[data-testid=tutor-grid]"));
  assert.ok(rendered.container.querySelector("[data-testid=tutor-card-alice-smith]"));
  assert.equal(rendered.container.querySelector("[data-testid=tutor-loading-state]"), null);

  await cleanupHome(rendered);
});

test("a tutor's card has an icon beside each subject, hidden from screen readers", async () => {
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify([{ ...tutor, subjects: ["Physics", "Science"] }]), {
        headers: { "content-type": "application/json" },
      }),
  );

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });

  const subjects = rendered.container.querySelector(
    "[data-testid=tutor-card-alice-smith] [data-testid=subject-icons]",
  );
  assert.equal(subjects?.textContent, "Physics, Science");
  assert.equal(subjects?.querySelectorAll("svg[aria-hidden=true]").length, 2);

  await cleanupHome(rendered);
});

test("lists full tutors after the ones taking students", async () => {
  const fullTutor = {
    ...tutor,
    id: 2,
    slug: "nora-lewis",
    name: "Nora Lewis",
    intake: "full" as const,
  };
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify([fullTutor, tutor]), {
        headers: { "content-type": "application/json" },
      }),
  );

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });

  const slugs = Array.from(
    rendered.container.querySelectorAll("[data-testid^=tutor-card-]"),
    (card) => card.getAttribute("data-testid"),
  );
  assert.deepEqual(slugs, ["tutor-card-alice-smith", "tutor-card-nora-lewis"]);

  await cleanupHome(rendered);
});

const mathsTutor = {
  ...tutor,
  id: 2,
  slug: "nora-lewis",
  name: "Nora Lewis",
  subjects: ["Maths", "Physics"],
};
const twoTutors = async () =>
  new Response(JSON.stringify([tutor, mathsTutor]), {
    headers: { "content-type": "application/json" },
  });
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });
const cardIds = ({ container }: RenderedHome) =>
  Array.from(container.querySelectorAll("[data-testid^=tutor-card-]"), (card) =>
    card.getAttribute("data-testid"),
  );
const subjectSelect = ({ container }: RenderedHome) =>
  container.querySelector<HTMLSelectElement>("[data-testid=subject-filter]");

test("choosing a subject keeps only its tutors, and puts it in the address", async () => {
  const rendered = await renderHome(twoTutors);
  await settle();

  const select = subjectSelect(rendered)!;
  assert.deepEqual(
    Array.from(select.options, (option) => option.text),
    ["All subjects", "English", "Maths", "Physics"],
  );

  const choose = (value: string) =>
    act(async () => {
      select.value = value;
      select.dispatchEvent(new rendered.dom.window.Event("change", { bubbles: true }));
    });
  await choose("Maths");
  assert.deepEqual(cardIds(rendered), ["tutor-card-nora-lewis"]);
  assert.equal(window.location.search, "?subject=maths");

  await choose("");
  assert.equal(cardIds(rendered).length, 2);
  assert.equal(window.location.search, "");

  await cleanupHome(rendered);
});

test("opening an address with a subject filters by it, or shows everyone if no tutor teaches it", async () => {
  const filtered = await renderHome(twoTutors, "http://localhost/?subject=physics");
  await settle();
  assert.equal(subjectSelect(filtered)?.value, "Physics");
  assert.deepEqual(cardIds(filtered), ["tutor-card-nora-lewis"]);
  await cleanupHome(filtered);

  const unknown = await renderHome(twoTutors, "http://localhost/?subject=law");
  await settle();
  assert.equal(subjectSelect(unknown)?.value, "");
  assert.equal(cardIds(unknown).length, 2);
  await cleanupHome(unknown);
});

test("there is no subject filter with only one subject to choose", async () => {
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify([tutor]), { headers: { "content-type": "application/json" } }),
  );
  await settle();
  assert.equal(subjectSelect(rendered), null);
  await cleanupHome(rendered);
});

test("says so when no tutors are listed", async () => {
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify([]), {
        headers: { "content-type": "application/json" },
      }),
  );

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });

  assert.ok(rendered.container.querySelector("[data-testid=tutor-grid-empty]"));
  assert.equal(rendered.container.querySelector("[data-testid=tutor-grid]"), null);

  await cleanupHome(rendered);
});

test("Home has no safeguarding note", async () => {
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify([tutor]), {
        headers: { "content-type": "application/json" },
      }),
  );

  assert.equal(rendered.container.querySelector("[data-testid=safeguarding-note]"), null);

  await cleanupHome(rendered);
});

test("the hero links down to how an enquiry works", async () => {
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify([tutor]), {
        headers: { "content-type": "application/json" },
      }),
  );

  const link = rendered.container.querySelector("[data-testid=link-hero-enquiry-steps]");
  assert.equal(link?.textContent, "How an enquiry works ");
  const target = rendered.container.querySelector(link?.getAttribute("href") ?? "#missing");
  assert.equal(target?.getAttribute("aria-labelledby"), "home-enquiry-title");

  await cleanupHome(rendered);
});

test("opening /#tutors jumps to the tutors once they load", async () => {
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify([tutor]), {
        headers: { "content-type": "application/json" },
      }),
    "http://localhost/#tutors",
  );

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });

  assert.deepEqual(rendered.scrolls, [{ id: "tutors", behavior: "auto" }]);
  assert.equal(document.activeElement?.id, "tutors");

  await cleanupHome(rendered);
});

test("opening Home without an anchor keeps the scroll", async () => {
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify([tutor]), {
        headers: { "content-type": "application/json" },
      }),
  );

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });

  assert.deepEqual(rendered.scrolls, []);

  await cleanupHome(rendered);
});

test("keeps the homepage visible and offers retry when tutors fail to load", async () => {
  const rendered = await renderHome(
    async () =>
      new Response(JSON.stringify({ message: "Tutor service unavailable" }), {
        status: 503,
        headers: { "content-type": "application/json" },
      }),
  );

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });

  assert.ok(rendered.container.querySelector("[data-testid=hero-title]"));
  assert.ok(rendered.container.querySelector("[data-testid=button-home-enquire]"));
  assert.ok(rendered.container.querySelector("[data-testid=error-state]"));
  assert.equal(rendered.container.querySelector("[data-testid=tutor-grid]"), null);
  assert.equal(
    rendered.container.querySelector("[data-testid=button-retry]")?.textContent?.trim(),
    "Try again",
  );

  await cleanupHome(rendered);
});
