import assert from "node:assert/strict";
import test from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SubjectsWithIcons } from "./SubjectsWithIcons";

test("each subject has an icon, hidden from screen readers, in her order", () => {
  const markup = renderToStaticMarkup(
    <SubjectsWithIcons subjects={["Physics", "Maths"]} iconSize={20} strokeWidth={2} />,
  );

  assert.equal(markup.match(/<svg[^>]*aria-hidden="true"/g)?.length, 2);
  assert.equal(markup.replace(/<[^>]+>/g, ""), "Physics, Maths");
});
