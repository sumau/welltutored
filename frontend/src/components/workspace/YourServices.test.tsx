import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";
import { act } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  getGetWorkspaceSessionQueryKey,
  getListWaysToLearnQueryKey,
  getListWorkspaceServicesQueryKey,
  type WorkspaceService,
  type WorkspaceSession,
} from "@/client";

const oneToOne = {
  id: 4,
  way: "one-to-one",
  title: "Essay writing",
  intake: "limited",
  startsAt: null,
  endsAt: null,
  ended: false,
} as WorkspaceService;

const sessionWith = (intake: "limited" | "full") =>
  ({
    id: 7,
    role: "tutor",
    tutor: { id: 2, slug: "maya-shah", intake },
  }) as unknown as WorkspaceSession;

/** The Intake line under "Your Services", for these Services and this session. */
async function intakeLine(services: WorkspaceService[], session: WorkspaceSession) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost/workspace",
  });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    location: dom.window.location,
    history: dom.window.history,
    addEventListener: dom.window.addEventListener.bind(dom.window),
    removeEventListener: dom.window.removeEventListener.bind(dom.window),
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const [{ createRoot }, { YourServices }] = await Promise.all([
    import("react-dom/client"),
    import("./YourServices"),
  ]);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  queryClient.setQueryData(getGetWorkspaceSessionQueryKey(), session);
  queryClient.setQueryData(getListWaysToLearnQueryKey(), []);
  queryClient.setQueryData(getListWorkspaceServicesQueryKey(), services);
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    await act(async () =>
      root.render(
        <QueryClientProvider client={queryClient}>
          <YourServices />
        </QueryClientProvider>,
      ),
    );
    return container.querySelector('[data-testid="your-intake"]')?.textContent;
  } finally {
    await act(async () => root.unmount());
    queryClient.clear();
    dom.window.close();
  }
}

test("Your Services says which Intake visitors see", async () => {
  assert.equal(
    await intakeLine([oneToOne], sessionWith("limited")),
    "Visitors see: Few spaces left. This comes from your Services.",
  );
});

test("with no current Services, Your Services asks for one", async () => {
  const line = "Add a Service to receive enquiries.";
  assert.equal(await intakeLine([], sessionWith("full")), line);
  assert.equal(
    await intakeLine([{ ...oneToOne, startsAt: "2020-01-01", ended: true }], sessionWith("full")),
    line,
  );
});
