import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

const port = 4173;
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
  stdio: "ignore",
  detached: false
});
let browser;
try {
  await delay(700);
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await page.addInitScript(() => { let calls = 0; Math.random = () => { calls++; return 0.000001; }; });
  const runtimeErrors = [];
  const failedLocalRequests = [];
  page.on("pageerror", error => runtimeErrors.push(error.message));
  page.on("requestfailed", request => {
    if (request.url().startsWith(`http://127.0.0.1:${port}/`)) {
      failedLocalRequests.push(request.url() + " — " + (request.failure()?.errorText || "request failed"));
    }
  });

  const response = await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
  if (!response?.ok()) throw new Error(`Game page returned HTTP ${response?.status()}`);
  // The game intentionally locks the fishing scene to landscape. Verify the portrait
  // rotation notice first, then rotate the emulated phone before testing gameplay.
  await page.waitForFunction(() => getComputedStyle(document.querySelector("#fx")).visibility === "hidden");
  const portraitNotice = await page.locator("body").evaluate(element => getComputedStyle(element, "::after").content);
  if (!portraitNotice.includes("Поверните телефон горизонтально")) {
    throw new Error("Portrait orientation does not show the landscape rotation notice");
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator("#action").waitFor({ state: "visible" });
  await page.waitForFunction(() => {
    const canvas = document.querySelector("#fx");
    return canvas && canvas.width > 0 && canvas.height > 0;
  });
  await page.waitForTimeout(1200);
  await mkdir("artifacts", { recursive: true });
  await page.screenshot({ path: "artifacts/game-mobile.png", fullPage: true });

  const initial = await page.evaluate(() => ({
    title: document.title,
    location: document.querySelector("#location")?.textContent,
    action: document.querySelector("#action")?.textContent,
    canvas: { width: document.querySelector("#fx")?.width, height: document.querySelector("#fx")?.height },
    background: getComputedStyle(document.body).backgroundImage
  }));
  if (!initial.title.includes("Рыбное место")) throw new Error("Game title is missing");
  if (!initial.location?.includes("КАМЫШОВОЕ ОЗЕРО")) throw new Error("Starting location is not Камышовое озеро");
  if (!initial.background || initial.background === "none") throw new Error("Lake background image is not applied");

  // Check the main navigation and the rod catalogue.
  await page.locator("#menu").click();
  await page.locator("#modal.open").waitFor();
  if ((await page.locator("#panelTitle").innerText()) !== "Меню") throw new Error("Main menu did not open");
  await page.locator("#close").click();
  await page.locator('[data-panel="Магазин"]').click();
  await page.locator('[data-shop-category="gear"]').waitFor();
  const rodCount = await page.locator(".shop-item").count();
  if (rodCount !== 12) throw new Error(`Expected 12 rods in the shop, found ${rodCount}`);
  await page.locator('[data-shop-category="spinning"]').click();
  if (!(await page.locator(".shop-subtabs").innerText()).includes("Спиннинг")) {
    throw new Error("Spinning category did not open");
  }
  await page.locator("#close").click();

  // Check the backpack and fish encyclopedia navigation.
  await page.locator('[data-panel="Рюкзак"]').click();
  await page.locator(".backpack-layout").waitFor();
  await page.locator("#close").click();
  await page.locator('[data-panel="Рыбы"]').click();
  await page.locator("#panelGrid").waitFor();
  await page.locator("#close").click();

  // Run the cast -> waiting -> bite -> hookset/reeling interaction.
  await page.locator("#action").click();
  await page.getByText("Заброс удочки…", { exact: true }).waitFor({ timeout: 3000 });
  await page.getByText("Ожидание поклёвки", { exact: true }).waitFor({ timeout: 4000 });
  await page.getByText("Подсечь", { exact: true }).waitFor({ timeout: 12000 });
  await page.locator("#action").evaluate(element => element.click());
  await page.getByText("Тянуть", { exact: true }).waitFor({ timeout: 3000 });
  await page.locator("#gaugeWrap.show").waitFor({ timeout: 3000 });
  await page.waitForTimeout(500);
  const reelUi = await page.evaluate(() => ({
    action: document.querySelector("#action")?.textContent,
    gaugeVisible: document.querySelector("#gaugeWrap")?.classList.contains("show"),
    marker: document.querySelector("#marker")?.style.left
  }));
  if (!reelUi.gaugeVisible) throw new Error("Reeling gauge did not appear");
  if (!await page.locator("#gaugeFill").count()) throw new Error("Single danger gauge fill is missing");
  if (await page.locator(".tension-meter, #tensionBar, .progress-meter, #progressBar").count()) throw new Error("A second progress/danger gauge is still present");
  // A fish surge is intentionally timed and intermittent. Its exact start
  // must not be required by a browser smoke test; deterministic surge behavior
  // is covered by the unit tests. Here verify the live marker and gauge render.
  const markerPosition = await page.locator("#marker").evaluate(element => {
    const value = Number.parseFloat(element.style.left);
    return { value, visible: element.getBoundingClientRect().width > 0 };
  });
  if (!markerPosition.visible || !Number.isFinite(markerPosition.value)) {
    throw new Error("Fish marker did not render at a valid position");
  }
  const dangerGauge = await page.locator(".gauge").evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { width: rect.width, height: rect.height, visible: rect.width > 0 && rect.height > 0 };
  });
  if (!dangerGauge.visible) throw new Error("Single danger gauge is not visible");
  // A zero danger value may legitimately render a zero-width fill. The gauge
  // itself must remain visible; its track carries the continuous color scale.
  if (!await page.locator("#gaugeFill").count()) throw new Error("Single danger gauge fill is missing");

  // Verify a narrower landscape phone layout does not overflow or hide the game.
  await page.setViewportSize({ width: 800, height: 360 });
  await page.locator("#action").waitFor({ state: "visible" });
  await page.locator("#gaugeWrap.show").waitFor({ state: "visible" });
  await page.waitForTimeout(300);
  const mobileLayout = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  if (mobileLayout.content > mobileLayout.viewport + 2) {
    throw new Error(`Horizontal overflow on mobile: content ${mobileLayout.content}px, viewport ${mobileLayout.viewport}px`);
  }
  await page.screenshot({ path: "artifacts/game-mobile-reeling.png", fullPage: true });

  // Continue the fight by holding the pull button. A short press is covered
  // by unit tests; the browser test verifies real pointer down/up behavior.
  const actionButton = page.locator("#action");
  const catchCard = page.locator("#catch.open");
  const deadline = Date.now() + 25000;
  const actionBox = await actionButton.boundingBox();
  if (!actionBox) throw new Error("Pull button has no clickable bounds");
  const actionX = actionBox.x + actionBox.width / 2;
  const actionY = actionBox.y + actionBox.height / 2;
  while (Date.now() < deadline && !(await catchCard.count())) {
    await page.mouse.move(actionX, actionY);
    await page.mouse.down();
    await page.waitForTimeout(350);
    await page.mouse.up();
    await page.waitForTimeout(80);
  }
  await catchCard.waitFor({ state: "visible", timeout: 1000 });
  const catchResult = await page.evaluate(() => ({
    fishName: document.querySelector("#fishName")?.textContent,
    fishInfo: document.querySelector("#fishInfo")?.textContent,
    keepVisible: !!document.querySelector("#keep")
  }));
  if (!catchResult.fishName?.trim()) throw new Error("Fish catch result did not show a fish name");
  if (!catchResult.fishInfo?.includes("Вес:")) throw new Error("Fish catch result did not show its weight");
  await page.locator("#keep").click();
  if (await page.locator("#catch.open").count()) throw new Error("Catch result did not close after keeping the fish");
  await page.locator("#menu").click();
  await page.locator('[data-open-panel="Рюкзак"]').click();
  await page.locator('[data-backpack-category="fish"]').click();
  await page.locator(".backpack-fish-list").waitFor();
  const inventoryText = await page.locator(".backpack-fish-list").innerText();
  if (!inventoryText.includes(catchResult.fishName)) throw new Error("Caught fish was not saved to the backpack");
  await page.locator("#close").click();

  if (runtimeErrors.length) throw new Error("Browser runtime errors: " + runtimeErrors.join(" | "));
  if (failedLocalRequests.length) throw new Error("Failed game assets: " + failedLocalRequests.join(" | "));
  console.log(JSON.stringify({ result: "PASS", initial, rodCount, reelUi, mobileLayout, catchResult, runtimeErrors, failedLocalRequests }, null, 2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}
