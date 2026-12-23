import { readFileSync } from "fs";
import { join } from "path";

const source = readFileSync(join(process.cwd(), "public/matomo.js"), "utf8");

// Runs public/matomo.js as if it had been loaded on the given hostname
const runOn = (hostname: string) => {
  const location = new URL(`https://${hostname}/en-US/login/reset-password?token=secret`);
  const fakeWindow: { location: URL; _paq?: unknown[][] } = { location };
  const fakeDocument = document.implementation.createHTMLDocument();
  new Function("window", "document", source)(fakeWindow, fakeDocument);
  return { paq: fakeWindow._paq, script: fakeDocument.querySelector("script") };
};

describe("public/matomo.js", () => {
  it("should track site 20 on dmptool.org", () => {
    const { paq, script } = runOn("dmptool.org");

    expect(paq).toContainEqual(["trackPageView"]);
    expect(paq).toContainEqual(["setSiteId", "20"]);
    expect(paq).toContainEqual(["setTrackerUrl", "https://matomo.cdlib.org/matomo.php"]);
    expect(script?.src).toBe("https://matomo.cdlib.org/matomo.js");
  });

  it("should leave the query string out of the tracked URL", () => {
    const { paq } = runOn("dmptool.org");

    expect(paq).toContainEqual(["setCustomUrl", "https://dmptool.org/en-US/login/reset-password"]);
    expect(JSON.stringify(paq)).not.toContain("secret");
  });

  it.each(["localhost", "dmptool-stg.cdlib.org"])("should not track on %s", (hostname) => {
    const { paq, script } = runOn(hostname);

    expect(paq).toBeUndefined();
    expect(script).toBeNull();
  });
});
