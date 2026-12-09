# The journey test, in full

The durable-tests skill keeps the rule and a short example; here is the whole section, with its reasons.

## The journey test

Every request gets at least one test a person could have done by hand. It starts on the first page a real
person sees (the sign-in page, signed in through its form as a real role with `signIn`, when the app has
sign-in; the home page otherwise) and goes through the main task to its goal **only through the UI**: no
`page.goto` past that first page, no OQL or forged call to set up a step or skip one. Green tests of each
piece do not prove the path: eight of them passed on a game nobody could play to the end.

- **Assert what the person sees**: the visible text, and when a state shows as a colour or as shown or
  hidden, the element's computed style (`toHaveCSS`, `toBeVisible`, or `getComputedStyle` in
  `page.evaluate`), never only its CSS class or the value in the database: a class check passed while a CSS
  rule painted the chosen colour in the background colour. An `oql` check may follow, never replace it.
- **Wait for Mendix after every click that runs a microflow**: `clickAndSettle(page, button, { until })`
  returns once no `/xas/` call is in flight and the progress indicator is gone, then waits for `until`,
  the state the click leads to; give it whenever there is one, it is the real guarantee. An assertion or
  a click straight after a plain `click()` reads or clicks the old page while the microflow still runs.

```ts
import { test, expect, signIn, signOut, oql, rowOf, clickAndSettle } from './mx';

test.afterEach(async ({ page }) => signOut(page));

test('a customer orders a mug, from the sign-in page to the confirmation', async ({ page }) => {
  await signIn(page, 'customer', '.mx-name-Home_ShopButton');     // the sign-in form, as the real role
  await clickAndSettle(page, page.locator('.mx-name-Home_ShopButton'), { until: page.locator('.mx-name-Shop_ProductGrid') });
  // the mug comes from the after-startup seed; a product the app does not seed, the test creates first
  await clickAndSettle(page, rowOf(page, 'Shop_ProductGrid', 'Blue mug').getByRole('button', { name: 'Add to cart' }),
    { until: page.getByText('1 item in your cart') });
  await clickAndSettle(page, page.locator('.mx-name-Shop_CheckoutButton'), { until: page.locator('.mx-name-Order_StatusBadge') });
  const badge = page.locator('.mx-name-Order_StatusBadge');
  await expect(badge).toHaveText('Placed');                               // the text the person reads
  await expect(badge).toHaveCSS('background-color', 'rgb(25, 135, 84)');  // and the colour they see
  const number = await page.locator('.mx-name-Order_Number').innerText();
  expect(oql(`select o.Status as S from Shop."Order" as o where o.Number = '${number}'`)).toEqual([{ S: 'Placed' }]);
});
```
