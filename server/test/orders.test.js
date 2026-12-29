// Runs against the built code and a real PostgreSQL database.
const { test, before, after, mock } = require("node:test");
const assert = require("node:assert/strict");

process.env.STAFF_KEYS = "test-sunset:sunset,test-other:other";
process.env.QR_SECRET = "test-qr-secret";

const { app } = require("../dist/app");
const { prisma } = require("../dist/orders/routes");
const { tableToken } = require("../dist/orders/access");

let server, url;
before(async () => {
  await prisma.orderLine.deleteMany(); // test database only
  await prisma.order.deleteMany();
  await prisma.tab.deleteMany();
  server = app.listen(0);
  url = `http://127.0.0.1:${server.address().port}/api/v1/orders`;
});
after(async () => {
  server.close();
  await prisma.$disconnect();
});

const staff = { "x-staff-key": "test-sunset" };
async function call(path, body, headers = staff) {
  const res = await fetch(url + path, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...headers },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const order = (extra) => ({
  outletId: "BAGA",
  place: "T4",
  source: "captain",
  items: [{ code: "SS057", quantity: 2 }],
  ...extra,
});
// Fakes only the clock. The time given is India time.
async function at(time, action) {
  mock.timers.enable({ apis: ["Date"], now: new Date(`2026-12-28T${time}+05:30`) });
  try {
    return await action();
  } finally {
    mock.timers.reset();
  }
}

test("happy hour starts at 4:00 pm and ends after 6:59 pm", async () => {
  for (const [time, price] of [["15:59:59", 240], ["16:00:00", 168], ["18:59:59", 168], ["19:00:00", 240]]) {
    const res = await at(time, () => call("", order()));
    assert.equal(res.status, 201);
    assert.equal(res.body.lines[0].unitPrice, price, time);
  }
});

test("server works out totals and ignores a sent total", async () => {
  const res = await at("12:00:00", () => call("", order({ total: 1, companyId: "other" })));
  assert.deepEqual([res.body.subtotal, res.body.gst, res.body.total], [480, 86.4, 566.4]);
});

test("one open tab per place, also when two orders arrive together", async () => {
  const [a, b] = await Promise.all([call("", order({ place: "S12" })), call("", order({ place: "S12" }))]);
  assert.equal(a.body.tabId, b.body.tabId);
  const c = await call("", order({ place: "S12", source: "counter" }));
  assert.equal(c.body.tabId, a.body.tabId);
  const d = await call("", order({ place: "S13", source: "order_desk" }));
  assert.notEqual(d.body.tabId, a.body.tabId);
});

test("bad orders are refused", async () => {
  for (const bad of [
    { items: [] },
    { items: [{ code: "NOPE", quantity: 1 }] },
    { items: [{ code: "SS078", quantity: 1 }] }, // another outlet's item
    { items: [{ code: "SS057", quantity: 0 }] },
    { items: [{ code: "SS057", quantity: 1.5 }] },
    { items: [{ code: "SS033", quantity: 1 }] }, // no price
    { place: "X1" },
    { source: "table_qr" },
  ]) {
    assert.equal((await call("", order(bad))).status, 400, JSON.stringify(bad));
  }
  assert.equal((await call("", order(), {})).status, 401);
});

test("another company gets not found", async () => {
  const made = await call("", order());
  const other = { "x-staff-key": "test-other" };
  assert.equal((await call(`/${made.body.id}`, null, other)).status, 404);
  assert.equal((await call(`/${made.body.id}/status`, { status: "PREPARING" }, other)).status, 404);
  assert.equal((await call("", order(), other)).status, 404);
});

test("status moves one step at a time", async () => {
  const { id } = (await call("", order())).body;
  const move = async (status) => (await call(`/${id}/status`, { status })).status;
  assert.equal(await move("READY"), 409);
  assert.equal(await move("PREPARING"), 200);
  assert.equal(await move("PLACED"), 409);
  assert.equal(await move("READY"), 200);
  assert.equal(await move("SERVED"), 200);
  assert.equal(await move("SERVED"), 409);
});

test("a table QR works only for its own table", async () => {
  const guest = { "x-table-token": tableToken("sunset", "BAGA", "T9") };
  const own = await call("", order({ place: "T9", source: "table_qr" }), guest);
  assert.equal(own.status, 201);
  assert.equal((await call("", order({ place: "T8", source: "table_qr" }), guest)).status, 403);
  assert.equal((await call(`/${own.body.id}`, null, guest)).status, 200);
  const elsewhere = await call("", order({ place: "T8" }));
  assert.equal((await call(`/${elsewhere.body.id}`, null, guest)).status, 404);
  assert.equal((await call(`/${own.body.id}/status`, { status: "PREPARING" }, guest)).status, 403);
  assert.equal((await call(`/${own.body.id}`, null, { "x-table-token": "a.b" })).status, 401);
});
