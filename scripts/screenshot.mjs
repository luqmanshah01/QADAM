/**
 * Takes full-page screenshots of a running page at real device widths.
 *
 * Why this exists: passing --window-size to headless Chrome does not reliably
 * set the *layout* viewport, so pages get captured at desktop width and simply
 * cropped — which makes a broken mobile layout look identical to a working one.
 * Driving the browser properly is the only way to trust the result.
 *
 * Usage:
 *   node scripts/screenshot.mjs                 # screenshots "/"
 *   node scripts/screenshot.mjs /shop /about    # screenshots several routes
 *
 * Output goes to /screenshots (git-ignored).
 */

import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.join(ROOT, "screenshots");
const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

const CHROME_CANDIDATES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

/** The three widths every page must be checked at before it is signed off. */
const VIEWPORTS = [
  { name: "mobile", width: 375, height: 812, isMobile: true },
  { name: "tablet", width: 768, height: 1024, isMobile: false },
  { name: "desktop", width: 1280, height: 900, isMobile: false },
];

async function findChrome() {
  const { access } = await import("node:fs/promises");
  for (const candidate of CHROME_CANDIDATES) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      // try the next one
    }
  }
  throw new Error("Could not find Chrome or Edge. Set CHROME_PATH.");
}

async function main() {
  /*
    Normalise the routes given on the command line.

    Git Bash on Windows rewrites any argument starting with "/" into a Windows
    path, so "/product/x" arrives as "C:/Program Files/Git/product/x". Accept
    routes with or without the leading slash, and strip that mangling if it
    happened, so both of these work:

      node scripts/screenshot.mjs product/oxford-leather-derby
      node scripts/screenshot.mjs /product/oxford-leather-derby
  */
  const routes = process.argv.slice(2).map((raw) => {
    const cleaned = raw.replace(/^[A-Za-z]:[\\/].*?[\\/]Git[\\/]/, "").replace(/\\/g, "/");
    return cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  });

  if (routes.length === 0) routes.push("/");

  const executablePath = process.env.CHROME_PATH ?? (await findChrome());

  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ["--disable-gpu", "--no-sandbox"],
  });

  try {
    for (const route of routes) {
      const slug = route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-");

      for (const vp of VIEWPORTS) {
        const page = await browser.newPage();
        await page.setViewport({
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 2,
          isMobile: vp.isMobile,
          hasTouch: vp.isMobile,
        });

        /*
          "domcontentloaded" rather than "networkidle0".

          In development Next.js holds a long-lived connection open for hot
          reloading, so the network never goes idle and networkidle0 times out.
          We wait for the DOM, then wait for the images explicitly below, which
          is what we actually care about.
        */
        await page.goto(`${BASE_URL}${route}`, {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });

        /*
          Scroll to the bottom and back up before capturing.

          Images below the fold are lazy-loaded — the browser deliberately does
          not fetch them until they are about to be seen. Without this scroll,
          a full-page screenshot shows empty grey boxes for every product below
          the first row, which looks like a bug but is not one.
        */
        await page.evaluate(async () => {
          const step = window.innerHeight / 2;
          for (let y = 0; y < document.body.scrollHeight; y += step) {
            window.scrollTo(0, y);
            await new Promise((resolve) => setTimeout(resolve, 60));
          }
          window.scrollTo(0, 0);
        });

        /*
          Wait for images that started loading during the scroll — but never
          wait forever. A single broken image would otherwise hang the run,
          and a broken image is exactly what a screenshot should reveal.
        */
        await page.evaluate(
          () =>
            Promise.race([
              Promise.all(
                [...document.images]
                  .filter((img) => !img.complete)
                  .map(
                    (img) =>
                      new Promise((res) => {
                        img.addEventListener("load", res, { once: true });
                        img.addEventListener("error", res, { once: true });
                      }),
                  ),
              ),
              new Promise((res) => setTimeout(res, 8000)),
            ]),
        );

        /*
          Hide the Next.js dev-tools bubble. It floats over the corner of every
          page in development and would otherwise appear in every screenshot.
        */
        await page.addStyleTag({
          content: "nextjs-portal, #next-logo, [data-nextjs-toast] { display: none !important; }",
        });

        /*
          Measure real horizontal overflow. If the document is wider than the
          viewport, the page side-scrolls on a phone — which is a bug, and one
          that is easy to miss by eye.
        */
        const overflow = await page.evaluate(() => {
          const docWidth = document.documentElement.scrollWidth;
          const viewWidth = document.documentElement.clientWidth;
          if (docWidth <= viewWidth) return null;

          const culprits = [...document.querySelectorAll("*")]
            .filter((el) => el.getBoundingClientRect().right > viewWidth + 1)
            .slice(0, 5)
            .map((el) => {
              const cls = typeof el.className === "string" ? el.className.slice(0, 70) : "";
              return `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""}`;
            });

          return { docWidth, viewWidth, culprits };
        });

        if (overflow) {
          console.log(
            `  ! ${slug} @ ${vp.name}: page is ${overflow.docWidth}px wide in a ` +
              `${overflow.viewWidth}px viewport — it scrolls sideways.`,
          );
          for (const c of overflow.culprits) console.log(`      overflowing: ${c}`);
        }

        const file = path.join(OUT_DIR, `${slug}-${vp.name}.png`);
        await page.screenshot({ path: file, fullPage: true });
        console.log(`  saved ${path.relative(ROOT, file)}${overflow ? " (has overflow)" : ""}`);

        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
