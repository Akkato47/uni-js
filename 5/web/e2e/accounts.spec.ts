import { test, expect } from "@playwright/test";

test("legacy purchase belongs to its account on another device", async ({
  page,
  browser,
  baseURL
}) => {
  const fields = {
    email: "kurs-migrate-" + crypto.randomUUID() + "@example.test",
    password: crypto.randomUUID()
  };
  const headers = { "X-Kurs-Client": "web" };
  const result = await page.request.post("/api/auth/register", { headers, data: fields });
  expect(result.ok()).toBeTruthy();
  const owner = await result.json();
  const purchase = {
    id: crypto.randomUUID(),
    name: "Bitcoin",
    coin: "bitcoin",
    quantity: 2,
    price: 12.5,
    date: "2025-01-02T12:00:00.000Z"
  };
  await page.goto("/");
  await page.evaluate(
    (p) => localStorage.setItem("kurs.buy.v1." + p.id, JSON.stringify(p)),
    purchase
  );
  await page.goto("/#/portfolio");
  await expect(page.locator(".history tbody tr")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".history tbody tr")).toHaveCount(1);
  expect(
    await page.evaluate((id) => localStorage.getItem("kurs.buy.v1." + id), purchase.id)
  ).toBeNull();
  const device = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  try {
    const login = await device.request.post("/api/auth/login", { headers, data: fields });
    expect(login.ok()).toBeTruthy();
    const rows = await device.request.get("/api/purchases", {
      headers: { "X-Kurs-Account": String(owner.id) }
    });
    expect(await rows.json()).toEqual([
      expect.objectContaining({ id: purchase.id, price: 12.5, quantity: 2 })
    ]);
    const phone = await device.newPage();
    await phone.goto("/#/portfolio");
    await expect(phone.locator(".history tbody tr")).toContainText("Bitcoin");
    const another = await device.request.post("/api/auth/register", {
      headers,
      data: { ...fields, email: "second-" + fields.email }
    });
    const user = await another.json();
    const empty = await device.request.get("/api/purchases", {
      headers: { "X-Kurs-Account": String(user.id) }
    });
    expect(await empty.json()).toEqual([]);
  } finally {
    await device.close();
  }
});
