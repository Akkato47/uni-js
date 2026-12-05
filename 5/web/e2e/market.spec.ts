import { test, expect } from "@playwright/test";
test("market, coin history, portfolio sync and rate limit", async ({ context, page }) => {
  const coins = Array.from({ length: 100 }, (_, index) => ({
    id: index === 0 ? "bitcoin" : "coin-" + index,
    name: index === 0 ? "Bitcoin" : "Coin " + index,
    symbol: index === 0 ? "btc" : "c" + index,
    current_price: 100 - index,
    market_cap_rank: index + 1,
    market_cap: 10000 - index,
    price_change_percentage_24h: index % 2 ? 2 : -1
  }));
  const periods = new Set<string>();
  let limited = false,
    marketRequests = 0;
  await context.route("**/api/**", async (route) => {
    const url = new URL(route.request().url()),
      path = url.pathname.slice(5);
    if (path.startsWith("auth/") || path.startsWith("purchases")) return route.continue();
    let data: unknown;
    if (path === "market") {
      marketRequests++;
      if (limited) return route.fulfill({ status: 429 });
      data = coins;
    } else if (path === "global")
      data = {
        data: {
          total_market_cap: { usd: 10000 },
          total_volume: { usd: 500 },
          market_cap_percentage: { btc: 50 },
          market_cap_change_percentage_24h_usd: 2
        }
      };
    else if (path === "coin/bitcoin") data = [coins[0]];
    else if (path === "quote/bitcoin") data = { bitcoin: { usd: 100, eur: 80, btc: 1 } };
    else if (path === "candles/bitcoin")
      data = [
        [1700000000000, 95, 105, 90, 100],
        [1700003600000, 100, 102, 85, 88]
      ];
    else if (path === "history/bitcoin") {
      periods.add(url.searchParams.get("days")!);
      data = {
        prices: [
          [1700000000000, 90],
          [1700003600000, 100]
        ]
      };
    } else throw Error("Unexpected endpoint " + path);
    await route.fulfill({ json: { data, updated: new Date().toISOString() } });
  });
  await page.clock.install();
  await page.goto("/");
  await expect(page.locator("tbody tr")).toHaveCount(100);
  await page.getByText("Доля Bitcoin", { exact: true }).click();
  await expect(page.getByText("Доля Bitcoin в общей капитализации криптовалют.")).toBeVisible();
  await page.getByLabel("Цена до, $").fill("3");
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await page.getByRole("button", { name: /^Цена / }).click();
  await expect(page.locator("tbody tr").first()).toContainText("Coin 99");
  await page.getByRole("button", { name: "Сбросить" }).click();
  await page.getByLabel("Поиск").fill("absent");
  await expect(page.getByText(/Совпадений нет/)).toBeVisible();
  await page.getByLabel("Поиск").fill("bitcoin");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  expect(marketRequests).toBe(1);
  await page.getByRole("link", { name: /Bitcoin/ }).click();
  for (const title of ["Неделя", "День", "Месяц", "Год"]) {
    await page.getByRole("button", { name: title, exact: true }).click();
    await expect(page.locator("canvas")).toBeVisible();
  }
  expect([...periods].sort()).toEqual(["1", "30", "365", "7"]);
  await page.getByRole("button", { name: "Свечи" }).click();
  await expect(page.getByRole("img", { name: "Свечной график цены в долларах" })).toBeVisible();
  await page.getByRole("button", { name: "День", exact: true }).click();
  await expect(page.getByText("Одна свеча · 30 минут")).toBeVisible();
  await page.getByRole("button", { name: "Линия" }).click();
  await expect(page.getByRole("img", { name: "История цены в долларах" })).toBeVisible();
  await page.getByLabel("Количество BTC").fill("2");
  await page.getByLabel("Валюта").selectOption("EUR");
  await expect(page.locator("output")).toHaveText("160 EUR");
  await page.getByLabel("Валюта").selectOption("BTC");
  await expect(page.locator("output")).toHaveText("2 BTC");
  await page.getByRole("link", { name: "Портфель" }).click();
  const email = "kurs-test-" + crypto.randomUUID() + "@example.test";
  const password = crypto.randomUUID();
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await page.getByLabel("Электронная почта").fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("button", { name: "Выйти" })).toBeVisible();
  await context.clearCookies({ name: "access_token" });
  await page.reload();
  await expect(page.getByRole("button", { name: "Выйти" })).toBeVisible();
  expect(
    (await context.cookies()).some((c) => c.name === "access_token" && c.httpOnly)
  ).toBeTruthy();
  const other = await context.newPage();
  await other.goto("/#/portfolio");
  await expect(other.getByText(/Добавьте первую покупку/)).toBeVisible();
  const picker = page.getByRole("combobox", { name: "Монета", exact: true });
  const price = page.getByLabel("Цена покупки за монету, $");
  await picker.fill("несуществующая монета");
  await expect(page.getByText("Монеты не найдены")).toBeVisible();
  await picker.fill("BITCO");
  await page.getByRole("option", { name: "Bitcoin BTC" }).click();
  await expect(price).toHaveValue("100");
  await picker.fill("bTc");
  await expect(page.getByRole("option")).toHaveCount(1);
  await picker.press("ArrowDown");
  await picker.press("Enter");
  await expect(price).toHaveAttribute("readonly", "");
  await page.getByLabel("Количество", { exact: true }).fill("2");
  await page.getByRole("button", { name: "Добавить покупку" }).click();
  await expect(other.locator(".totals")).toContainText("200 $");
  await expect(other.locator("tbody tr").last()).toContainText("100 $");
  await expect(other.locator("canvas")).toBeVisible();
  await other.reload();
  await expect(other.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("link", { name: "Рынок", exact: true }).click();
  await page.getByRole("button", { name: "Сбросить" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(100);
  await page.evaluate(() => window.scrollTo(0, 600));
  const scroll = await page.evaluate(() => window.scrollY);
  const before = marketRequests;
  await page.clock.fastForward(45000);
  await expect.poll(() => marketRequests).toBeGreaterThan(before);
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  limited = true;
  await page.getByRole("button", { name: "Обновить" }).click();
  await expect(page.getByRole("alert")).toContainText("ограничил запросы");
  await other.reload();
  await other.getByRole("combobox", { name: "Монета" }).fill("btc");
  await other.getByRole("option", { name: "Bitcoin BTC" }).click();
  await expect(other.getByText(/Цена из кэша/)).toBeVisible();
  await expect(other.getByLabel("Цена покупки за монету, $")).toHaveValue("100");
  await other.setViewportSize({ width: 360, height: 780 });
  await other.getByRole("button", { name: "Изменить" }).click();
  await other.getByLabel("Новое количество").fill("3");
  await other.getByLabel("Новая цена, $").fill("80");
  await other.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(other.locator(".totals")).toContainText("240 $");
  await expect(other.locator(".totals")).toContainText("60 $");
  expect(await other.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await other.getByRole("button", { name: "Выйти" }).click();
  await other.getByLabel("Электронная почта").fill(email);
  await other.getByLabel("Пароль", { exact: true }).fill(password);
  await other.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(other.locator("tbody tr")).toContainText("80 $");
  await other.getByRole("button", { name: "Удалить", exact: true }).click();
  await other.getByRole("button", { name: "Да, удалить" }).click();
  await expect(other.locator("tbody tr")).toHaveCount(0);
  await expect(page.locator("tbody tr")).toHaveCount(100);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
