import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

test("verification links never show a demo or a verified pack before the API responds", async (t) => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    oxc: { jsx: { runtime: "automatic" } },
  });
  t.after(() => server.close());
  const { default: Verify, Confirmation } = await server.ssrLoadModule("/src/pages/Verify.jsx");

  // Server rendering captures the first paint without running effects or submitting a real code.
  function render(url) {
    const page = createElement(MemoryRouter, { initialEntries: [url] }, createElement(Verify));
    const html = renderToStaticMarkup(createElement(HelmetProvider, null, page));
    assert.doesNotMatch(html, /\bdemo\b|your product (?:link )?is verified|calcium|CP7K3M/i, url);
    assert.doesNotMatch(html, /<(?:button|input|form)\b|enter (?:the |its )?sticker code/i, url);
    return html;
  }

  for (const url of ["/verify", "/verify?from=calcium"]) {
    assert.match(render(url), /Checking QR code link/);
  }
  const pending = render("/verify?code=cp-7k3m");
  assert.match(pending, /role="status"/);
  assert.match(pending, /Verifying your product/);
  assert.match(render("/verify?code="), /role="alert"/);
  assert.match(render("/verify?code=CP7K3MEXTRA"), /role="alert"/);

  // Verified confirmation cards link back to the homepage.
  for (const pack of [false, true]) {
    const card = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Confirmation, { pack })));
    assert.match(card, /<a[^>]*href="\/"[^>]*>Back to Home<\/a>/);
    assert.match(card, pack ? /Your product is verified/ : /Your product link is verified/);
  }
});
