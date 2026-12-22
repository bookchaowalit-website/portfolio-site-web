import { test, expect } from "@playwright/test";

/**
 * Keyboard-only checks for help dialog Escape / focus return.
 * Desktop project only — help trigger is md+ visible.
 */
test.describe("Help dialog keyboard", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("opens from toolbar, Escape closes, focus returns to trigger", async ({
    page,
  }) => {
    await page.goto("/en");

    const trigger = page.getByRole("button", {
      name: /keyboard shortcuts help/i,
    });
    await expect(trigger).toBeVisible();
    await trigger.click();

    const dialog = page.getByRole("dialog", {
      name: /keyboard shortcuts and help/i,
    });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("data-help-dialog", "true");

    // Escape must close (wait until detached/hidden — not mid-exit animation only)
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden({ timeout: 3000 });

    // Focus should return to the ? trigger for keyboard continuity
    await expect(trigger).toBeFocused({ timeout: 2000 });
  });

  test("close button also dismisses dialog", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("button", { name: /keyboard shortcuts help/i }).click();
    const dialog = page.getByRole("dialog", {
      name: /keyboard shortcuts and help/i,
    });
    await expect(dialog).toBeVisible();
    await page.getByRole("button", { name: /close help dialog/i }).click();
    await expect(dialog).toBeHidden({ timeout: 3000 });
  });
});

/**
 * Contact form: every field must show a visible keyboard focus indicator
 * (a solid outline, not only a faint box-shadow) in both locales and themes,
 * in DOM order, with each validation message right after its field.
 */
const CONTACT_FIELDS = ["name", "email", "subject", "message"] as const;

for (const locale of ["en", "th"] as const) {
  for (const theme of ["light", "dark"] as const) {
    test.describe(`Contact form keyboard focus (${locale}, ${theme})`, () => {
      test.use({ viewport: { width: 1280, height: 800 } });

      test("Tab and Shift+Tab show a focus outline on every field", async ({
        page,
      }) => {
        await page.addInitScript((value) => {
          window.localStorage.setItem("theme", value);
        }, theme);
        await page.goto(`/${locale}/contact`);
        const html = page.locator("html");
        if (theme === "dark") {
          await expect(html).toHaveClass(/dark/);
        } else {
          await expect(html).not.toHaveClass(/dark/);
        }

        const expectFocusOutline = async (id: string) => {
          const field = page.locator(`#${id}`);
          await expect(field).toBeFocused();
          const outline = await field.evaluate((el) => {
            const style = getComputedStyle(el);
            const probe = document.createElement("canvas").getContext("2d")!;
            const rgbaOf = (color: string) => {
              probe.clearRect(0, 0, 1, 1);
              probe.fillStyle = color;
              probe.fillRect(0, 0, 1, 1);
              return Array.from(probe.getImageData(0, 0, 1, 1).data);
            };
            const ring = rgbaOf(style.outlineColor);
            const pageColor = rgbaOf(
              getComputedStyle(document.body).backgroundColor,
            );
            return {
              focusVisible: el.matches(":focus-visible"),
              style: style.outlineStyle,
              width: parseFloat(style.outlineWidth),
              alpha: ring[3],
              // Largest channel gap between the outline and the page behind it.
              distance: Math.max(
                ...[0, 1, 2].map((i) => Math.abs(ring[i] - pageColor[i])),
              ),
            };
          });
          expect(outline.focusVisible, `${id} :focus-visible`).toBe(true);
          expect(outline.style, `${id} outline-style`).toBe("solid");
          expect(outline.width, `${id} outline-width`).toBeGreaterThanOrEqual(2);
          expect(outline.alpha, `${id} outline opacity`).toBe(255);
          expect(outline.distance, `${id} outline vs page`).toBeGreaterThan(100);
        };

        await page.locator("#name").focus();
        await expectFocusOutline("name");
        for (const id of CONTACT_FIELDS.slice(1)) {
          await page.keyboard.press("Tab");
          await expectFocusOutline(id);
        }
        for (const id of [...CONTACT_FIELDS].reverse().slice(1)) {
          await page.keyboard.press("Shift+Tab");
          await expectFocusOutline(id);
        }

        // Leaving empty fields shows their messages directly after the field.
        for (const id of ["email", "subject", "message"]) {
          const field = page.locator(`#${id}`);
          await expect(field).toHaveAttribute("aria-describedby", `${id}-error`);
          const nextId = await field.evaluate(
            (el) => el.nextElementSibling?.id ?? null,
          );
          expect(nextId).toBe(`${id}-error`);
        }
      });
    });
  }
}
