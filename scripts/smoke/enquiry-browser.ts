import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright-core";
import { resolveBaseUrl, resolveTimeoutMs } from "./shared.js";

const CHROMIUM_PATH_ENV_KEY = "SMOKE_CHROMIUM_PATH";

class BrowserSmokeCheckError extends Error {}

async function activeElementId(page: Page) {
  return page.evaluate(() => {
    const activeElement = (globalThis as any).document.activeElement;
    return activeElement?.id || activeElement?.getAttribute("data-testid") || "";
  });
}

async function tabUntil(
  page: Page,
  expectedId: string,
  timeoutMs: number,
) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await page.keyboard.press("Tab");
    if ((await activeElementId(page)) === expectedId) return;
  }
  throw new BrowserSmokeCheckError(
    `Keyboard focus did not reach "${expectedId}" before the ${timeoutMs}ms timeout.`,
  );
}

async function expectActive(
  page: Page,
  expectedId: string,
) {
  const actualId = await activeElementId(page);
  if (actualId !== expectedId) {
    throw new BrowserSmokeCheckError(
      `Expected keyboard focus on "${expectedId}", found "${actualId || "document body"}".`,
    );
  }
}

async function tabTo(
  page: Page,
  expectedId: string,
) {
  await page.keyboard.press("Tab");
  await expectActive(page, expectedId);
}

// From the tutor to the parent's name. When she has open Services, "How
// would you like to learn?" sits between: Tab lands once on its chosen
// option, Not sure yet to start with, and the next Tab leaves the group.
async function tabPastWaysToLearn(page: Page) {
  await page.keyboard.press("Tab");
  if ((await activeElementId(page)).startsWith("enquiry-way-")) {
    await expectActive(page, "enquiry-way-not-sure");
    await page.keyboard.press("Tab");
  }
  await expectActive(page, "enquiry-parent-name");
}

async function fillFocused(
  page: Page,
  value: string,
) {
  await page.keyboard.insertText(value);
}

async function expectSuccessfulReceipt(
  page: Page,
  timeoutMs: number,
) {
  const receipt = page.locator("[data-testid=enquiry-success]");
  await receipt.waitFor({ state: "visible", timeout: timeoutMs });
  if ((await receipt.getAttribute("role")) !== "status") {
    throw new BrowserSmokeCheckError("The success receipt is not a status announcement.");
  }
  if ((await receipt.getAttribute("aria-live")) !== "polite") {
    throw new BrowserSmokeCheckError("The success receipt is not announced politely.");
  }
  const text = await receipt.innerText();
  if (!text.includes("by email to eleanor@example.com")) {
    throw new BrowserSmokeCheckError(
      "The success receipt did not name the reply address.",
    );
  }
  if (!text.includes("You don't need to do anything else.")) {
    throw new BrowserSmokeCheckError(
      "The success receipt did not tell the visitor they are done.",
    );
  }
  await expectActive(page, "enquiry-success");
}

async function publishedAcceptingTutor(
  page: Page,
  baseUrl: URL,
  timeoutMs: number,
) {
  const response = await page.request.get(
    new URL("/api/tutors", baseUrl).toString(),
    { timeout: timeoutMs },
  );
  if (!response.ok()) {
    throw new BrowserSmokeCheckError(
      `Could not load published tutors before the profile check (HTTP ${response.status()}).`,
    );
  }

  const tutors: unknown = await response.json();
  if (!Array.isArray(tutors)) {
    throw new BrowserSmokeCheckError(
      "The published tutor catalogue was not an array.",
    );
  }

  const tutor = tutors.find(
    (candidate): candidate is { slug: string; name: string } =>
      typeof candidate === "object" &&
      candidate !== null &&
      typeof (candidate as { slug?: unknown }).slug === "string" &&
      typeof (candidate as { name?: unknown }).name === "string" &&
      (candidate as { intake?: unknown }).intake !== "full",
  );
  if (!tutor) {
    throw new BrowserSmokeCheckError(
      "The published tutor catalogue did not contain an accepting tutor profile.",
    );
  }
  return tutor;
}

async function publishedFullTutor(
  page: Page,
  baseUrl: URL,
  timeoutMs: number,
) {
  const response = await page.request.get(
    new URL("/api/tutors", baseUrl).toString(),
    { timeout: timeoutMs },
  );
  if (!response.ok()) {
    throw new BrowserSmokeCheckError(
      `Could not load published tutors before the full profile check (HTTP ${response.status()}).`,
    );
  }

  const tutors: unknown = await response.json();
  if (!Array.isArray(tutors)) {
    throw new BrowserSmokeCheckError(
      "The published tutor catalogue was not an array.",
    );
  }

  const tutor = tutors.find(
    (candidate): candidate is { slug: string; name: string } =>
      typeof candidate === "object" &&
      candidate !== null &&
      typeof (candidate as { slug?: unknown }).slug === "string" &&
      typeof (candidate as { name?: unknown }).name === "string" &&
      (candidate as { intake?: unknown }).intake === "full",
  );
  if (!tutor) {
    return undefined;
  }
  return tutor;
}

async function runTutorProfileSmokeCheck(
  page: Page,
  baseUrl: URL,
  timeoutMs: number,
) {
  const tutor = await publishedAcceptingTutor(page, baseUrl, timeoutMs);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(
    new URL(
      `/tutors/${encodeURIComponent(tutor.slug)}`,
      baseUrl,
    ).toString(),
    {
      waitUntil: "domcontentloaded",
      timeout: timeoutMs,
    },
  );

  // The profile has no form of its own: its button opens /enquire with her
  // already chosen.
  const profileButton = page.locator("[data-testid=button-profile-enquire]");
  await profileButton.waitFor({ state: "visible", timeout: timeoutMs });
  await profileButton.focus();
  await page.keyboard.press("Enter");
  await page.locator("[data-testid=enquiry-form]").waitFor({
    state: "visible",
    timeout: timeoutMs,
  });

  if (await page.locator("#enquiry-tutor").inputValue() !== tutor.slug) {
    throw new BrowserSmokeCheckError(
      "The tutor profile's enquiry button did not open the form with her chosen.",
    );
  }

  await tabUntil(page, "enquiry-tutor", timeoutMs);
  await tabPastWaysToLearn(page);
  await fillFocused(page, "Eleanor James");
  await tabTo(page, "enquiry-parent-email");
  await fillFocused(page, "eleanor@example.com");
  await tabTo(page, "enquiry-student-name");
  await fillFocused(page, "Maya");
  await tabTo(page, "enquiry-student-age");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  if (
    await page.locator("#enquiry-student-age").inputValue() !== "13-15"
  ) {
    throw new BrowserSmokeCheckError(
      "Keyboard selection did not choose the student's age on the tutor profile.",
    );
  }
  await tabTo(page, "enquiry-message");
  // Replace the note the message starts with.
  await page.keyboard.press("Control+A");
  await fillFocused(page, "Maya would benefit from essay planning support.");
  await tabTo(page, "button-submit-enquiry");

  if (await page.locator("[data-testid=button-submit-enquiry]").isDisabled()) {
    throw new BrowserSmokeCheckError(
      "The completed tutor profile enquiry remained disabled at the submission step.",
    );
  }
  await page.keyboard.press("Enter");
  await expectSuccessfulReceipt(page, timeoutMs);

  console.log(`  ✓ tutor profile keyboard enquiry for ${tutor.name}`);

  const fullTutor = await publishedFullTutor(page, baseUrl, timeoutMs);
  if (!fullTutor) {
    console.log("  - full tutor profile check skipped because none are published");
    return;
  }

  await page.goto(
    new URL(
      `/tutors/${encodeURIComponent(fullTutor.slug)}`,
      baseUrl,
    ).toString(),
    {
      waitUntil: "domcontentloaded",
      timeout: timeoutMs,
    },
  );

  const fullNotice = page.locator("[data-testid=tutor-enquiry-unavailable]");
  await fullNotice.waitFor({ state: "visible", timeout: timeoutMs });
  if (!(await fullNotice.innerText()).includes("not currently accepting enquiries")) {
    throw new BrowserSmokeCheckError(
      "The full tutor profile did not explain that enquiries are unavailable.",
    );
  }
  if (await page.locator("[data-testid=enquiry-form]").count() !== 0) {
    throw new BrowserSmokeCheckError(
      "The full tutor profile unexpectedly rendered an enquiry form.",
    );
  }
  if (await page.locator("#enquiry-tutor").count() !== 0) {
    throw new BrowserSmokeCheckError(
      "The full tutor profile unexpectedly rendered a preselected tutor control.",
    );
  }
  if (await page.locator("button[type=submit]").count() !== 0) {
    throw new BrowserSmokeCheckError(
      "The full tutor profile unexpectedly exposed a submit control.",
    );
  }

  console.log(`  ✓ full tutor profile blocks enquiries for ${fullTutor.name}`);
}

async function runBrowserSmokeCheck() {
  const baseUrl = resolveBaseUrl();
  const timeoutMs = resolveTimeoutMs();
  const executablePath = process.env[CHROMIUM_PATH_ENV_KEY]?.trim();
  if (!executablePath) {
    // playwright-core ships no browser, and none of this project's images
    // carry one, so there is no sensible default to fall back to. This check
    // runs from wherever a Chromium already exists.
    throw new BrowserSmokeCheckError(
      `${CHROMIUM_PATH_ENV_KEY} must name a Chromium executable: ` +
        "playwright-core bundles no browser.",
    );
  }
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox"],
  });

  try {
    const page = await browser.newPage();
    let interceptedEnquiryRequests = 0;
    await page.route("**/api/enquiries", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }

      interceptedEnquiryRequests += 1;
      if (interceptedEnquiryRequests === 1) {
        await route.abort("timedout");
        return;
      }

      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          id: 42,
          tutorName: "Alice Smith",
          receivedAt: "2026-09-19T12:00:00.000Z",
          deliveryStatus: "delivered",
          message: "Enquiry sent to Alice Smith.",
        }),
      });
    });

    await page.goto(new URL("/enquire", baseUrl).toString(), {
      waitUntil: "domcontentloaded",
      timeout: timeoutMs,
    });
    await page.locator("[data-testid=enquiry-form]").waitFor({
      state: "visible",
      timeout: timeoutMs,
    });

    await tabUntil(page, "enquiry-tutor", timeoutMs);
    await page.keyboard.press("ArrowDown");
    if (!(await page.locator("#enquiry-tutor").inputValue())) {
      throw new BrowserSmokeCheckError(
        "Keyboard selection did not choose the available tutor.",
      );
    }
    await tabPastWaysToLearn(page);
    await fillFocused(page, "Eleanor James");
    await tabTo(page, "enquiry-parent-email");
    await fillFocused(page, "not-an-email");
    await tabTo(page, "enquiry-student-name");
    await fillFocused(page, "Maya");
    await tabTo(page, "enquiry-student-age");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    if (
      await page.locator("#enquiry-student-age").inputValue() !== "13-15"
    ) {
      throw new BrowserSmokeCheckError(
        "Keyboard selection did not choose the student's age.",
      );
    }
    await tabTo(page, "enquiry-message");
    // Replace the note the message starts with.
    await page.keyboard.press("Control+A");
    await fillFocused(page, "Maya would benefit from essay planning support.");

    await page.keyboard.press("Tab");
    await expectActive(page, "button-submit-enquiry");
    await page.keyboard.press("Enter");
    await page.locator("#enquiry-parent-email-error").waitFor({
      state: "visible",
      timeout: timeoutMs,
    });
    await expectActive(page, "enquiry-parent-email");
    if (
      (await page.locator("#enquiry-parent-email").getAttribute("aria-invalid")) !==
      "true"
    ) {
      throw new BrowserSmokeCheckError(
        "Invalid email submission did not announce the invalid field.",
      );
    }

    await page.keyboard.press("Control+A");
    await fillFocused(page, "eleanor@example.com");
    await tabTo(page, "enquiry-student-name");
    await tabTo(page, "enquiry-student-age");
    await tabTo(page, "enquiry-message");
    await page.keyboard.press("Tab");
    await expectActive(page, "button-submit-enquiry");
    if (await page.locator("[data-testid=button-submit-enquiry]").isDisabled()) {
      throw new BrowserSmokeCheckError(
        "The completed enquiry remained disabled at the submission step.",
      );
    }
    await page.keyboard.press("Enter");

    const submitError = page.locator("[data-testid=error-enquiry-submit]");
    await submitError.waitFor({ state: "visible", timeout: timeoutMs });
    if ((await submitError.getAttribute("role")) !== "alert") {
      throw new BrowserSmokeCheckError(
        "The failed enquiry response did not announce a submission error.",
      );
    }
    if (
      (await submitError.innerText()) !==
      "We could not record your enquiry. Please check the details and try again."
    ) {
      throw new BrowserSmokeCheckError(
        "The failed enquiry response announced the wrong submission error.",
      );
    }
    if (interceptedEnquiryRequests !== 1) {
      throw new BrowserSmokeCheckError(
        "The failed enquiry response unexpectedly created or retried production data.",
      );
    }
    for (const [fieldId, expectedValue] of [
      ["enquiry-parent-name", "Eleanor James"],
      ["enquiry-parent-email", "eleanor@example.com"],
      ["enquiry-tutor", await page.locator("#enquiry-tutor").inputValue()],
      ["enquiry-student-name", "Maya"],
      ["enquiry-student-age", "13-15"],
      ["enquiry-message", "Maya would benefit from essay planning support."],
    ] as const) {
      if (await page.locator(`#${fieldId}`).inputValue() !== expectedValue) {
        throw new BrowserSmokeCheckError(
          `The failed enquiry response cleared "${fieldId}" instead of preserving it.`,
        );
      }
    }
    await expectActive(page, "button-submit-enquiry");
    await page.keyboard.press("Enter");
    await expectSuccessfulReceipt(page, timeoutMs);
    if (Number(interceptedEnquiryRequests) !== 2) {
      throw new BrowserSmokeCheckError(
        "The keyboard retry did not submit the enquiry exactly once.",
      );
    }

    await runTutorProfileSmokeCheck(page, baseUrl, timeoutMs);

    console.log(`Enquiry keyboard smoke check passed for ${baseUrl.origin}`);
    console.log("  ✓ native Tab order to Send");
    console.log("  ✓ Enter on Send focuses the invalid field");
    console.log("  ✓ announced network-error recovery and keyboard retry");
    console.log("  ✓ standalone keyboard submission and announced success receipt");
    console.log("  ✓ preselected-tutor profile submission and announced success receipt");
  } finally {
    await browser.close();
  }
}

export async function main(): Promise<number> {
  try {
    await runBrowserSmokeCheck();
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Enquiry keyboard smoke check failed: ${message}`);
    return 1;
  }
}

const invokedFile = process.argv[1] ? resolve(process.argv[1]) : undefined;
const currentFile = resolve(fileURLToPath(import.meta.url));

if (invokedFile === currentFile) {
  process.exitCode = await main();
}