import assert from "node:assert/strict";
import { test } from "node:test";
import { isNewer, updateNotice } from "../src/action.js";

const client = (answer) => ({
  calls: [],
  async rest(path) {
    this.calls.push(path);
    if (answer instanceof Error) throw answer;
    return { data: answer, link: "" };
  },
});

test("isNewer compares versions part by part, with or without the v", () => {
  assert.equal(isNewer("1.0.0", "0.10.0"), true);
  assert.equal(isNewer("v0.10.0", "0.9.1"), true);
  assert.equal(isNewer("1.2.0", "1.10.0"), false);
  assert.equal(isNewer("1.0.0", "1.0.0"), false);
  assert.equal(isNewer("0.9.0", "1.0.0"), false);
  assert.equal(isNewer("latest", "1.0.0"), false);
});

test("a run behind the latest release says so, and names @v1", async () => {
  const c = client({ tag_name: "v1.1.0" });
  const notice = await updateNotice(c, "1.0.0");
  assert.deepEqual(c.calls, ["/repos/gfazioli/glancecard/releases/latest"]);
  assert.equal(
    notice,
    "glancecard 1.1.0 is out; this run used 1.0.0. Point the uses: line at gfazioli/glancecard@v1 to always run the latest release, or merge the pull request Dependabot opens for it.",
  );
});

test("a run behind within its major names that major's tag", async () => {
  assert.match(await updateNotice(client({ tag_name: "v2.3.0" }), "2.1.0"), /this run used 2\.1\.0\. Point the uses: line at gfazioli\/glancecard@v2 /);
});

test("a new major version is named as one, with its own tag", async () => {
  assert.equal(
    await updateNotice(client({ tag_name: "v2.0.0" }), "1.4.0"),
    "glancecard 2.0.0 is out, a new major version; this run used 1.4.0. Read its release notes, then point the uses: line at gfazioli/glancecard@v2.",
  );
});

test("a run on the latest release or ahead of it says nothing, and an unreadable release never fails the run", async () => {
  for (const answer of [{ tag_name: "v1.0.0" }, { tag_name: "v0.10.0" }, new Error("GET: HTTP 403"), {}, null])
    assert.equal(await updateNotice(client(answer), "1.0.0"), null);
});
