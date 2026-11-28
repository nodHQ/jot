import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Button } from "../src/components/ui/button";
import { ErrorMessage, Field, Input } from "../src/components/ui/fields";

test("primary actions share a stable blue treatment", () => {
  const primary = renderToStaticMarkup(<Button>go</Button>);
  const sky = renderToStaticMarkup(<Button variant="sky">go</Button>);
  expect(primary).toContain("rounded-full");
  expect(primary).toContain("bg-[#0866ff]");
  expect(primary).toBe(sky);
  expect(primary).not.toContain("translate-y");
});

test("asChild renders the child element", () => {
  expect(
    renderToStaticMarkup(
      <Button asChild>
        <a href="/x">x</a>
      </Button>,
    ),
  ).toStartWith("<a");
});

test("Field ties its label to the control", () => {
  const html = renderToStaticMarkup(
    <Field label="Email" htmlFor="email">
      <Input id="email" />
    </Field>,
  );
  expect(html).toContain('for="email"');
  expect(html).toContain('id="email"');
});

test("ErrorMessage renders nothing without a message", () => {
  expect(renderToStaticMarkup(<ErrorMessage message="" />)).toBe("");
});
