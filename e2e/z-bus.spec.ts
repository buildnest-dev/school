import { expect, request as pwRequest, test, type APIRequestContext } from "@playwright/test";

/** Bus helper trips: boarding, drop-off, a helper change, location and what the family sees. */
const PASSWORD = "ChangeMe#2026";
const base = "http://localhost:3000";

async function as(email: string): Promise<APIRequestContext> {
  const ctx = await pwRequest.newContext({ baseURL: base });
  const res = await ctx.post("/api/auth/login", { data: { email, password: PASSWORD } });
  expect(res.status(), `login ${email}`).toBe(200);
  return ctx;
}

test.describe.configure({ mode: "serial" });

let helper: APIRequestContext;
let transport: APIRequestContext;
let parent: APIRequestContext;
let teacher: APIRequestContext;
let other: APIRequestContext;
let routeId = "";
let kidId = "";
let morning = "";

test.beforeAll(async () => {
  [helper, transport, parent, teacher, other] = await Promise.all([
    as("helper@demo.test"),
    as("transport@demo.test"),
    as("parent@demo.test"),
    as("teacher@demo.test"),
    as("principal@other.test"),
  ]);
  const routes = (await (await transport.get("/api/transport/routes")).json()).items as {
    id: string;
    name: string;
    stops: { id: string }[];
  }[];
  const r = routes.find((x) => x.name === "Route 1 - North")!;
  routeId = r.id;
  const kids = (await (await parent.get("/api/me/children")).json()) as { id: string }[];
  kidId = kids[0]!.id;
  const put = await transport.put(`/api/transport/students/${kidId}`, {
    data: { routeId, stopId: r.stops[0]!.id },
  });
  expect(put.status()).toBe(200);
});

test("only bus staff can start a trip", async () => {
  expect(
    (await teacher.post("/api/bus/trips", { data: { routeId, direction: "to_school" } })).status(),
  ).toBe(403);
  expect(
    (await parent.post("/api/bus/trips", { data: { routeId, direction: "to_school" } })).status(),
  ).toBe(403);
  expect(
    (await other.post("/api/bus/trips", { data: { routeId, direction: "to_school" } })).status(),
  ).toBe(404); // another school's principal: this bus does not exist there
  expect((await parent.get("/api/bus/routes")).status()).toBe(403);
  expect((await parent.get("/api/bus/routes")).status()).toBe(403);
});

test("the helper starts the morning trip and marks the child", async () => {
  const routes = (await (await helper.get("/api/bus/routes")).json()).items as {
    id: string;
    riders: number;
  }[];
  expect(routes.find((r) => r.id === routeId)!.riders).toBeGreaterThan(0);
  const start = await helper.post("/api/bus/trips", { data: { routeId, direction: "to_school" } });
  expect(start.status()).toBe(201);
  morning = (await start.json()).id;
  const trip = await (await helper.get(`/api/bus/trips/${morning}`)).json();
  expect(trip.helper).toBe("Ganesh Yadav");
  const rider = trip.riders.find((r: { studentId: string }) => r.studentId === kidId);
  expect(rider.status).toBe("waiting");

  expect(
    (
      await helper.patch(`/api/bus/trips/${morning}/riders/${kidId}`, {
        data: { status: "boarded" },
      })
    ).status(),
  ).toBe(200);
  const seen = (await (await parent.get("/api/me/bus")).json()).items.find(
    (k: { id: string }) => k.id === kidId,
  );
  expect(seen.trips[0]).toMatchObject({
    status: "running",
    childStatus: "boarded",
    helper: "Ganesh Yadav",
  });
});

test("a left-midway note is required, and the family sees it", async () => {
  const noNote = await helper.patch(`/api/bus/trips/${morning}/riders/${kidId}`, {
    data: { status: "left_midway" },
  });
  expect(noNote.status()).toBe(422);
  const ok = await helper.patch(`/api/bus/trips/${morning}/riders/${kidId}`, {
    data: { status: "left_midway", note: "Went with the father near the market" },
  });
  expect(ok.status()).toBe(200);
  const seen = (await (await parent.get("/api/me/bus")).json()).items.find(
    (k: { id: string }) => k.id === kidId,
  );
  expect(seen.trips[0].childStatus).toBe("left_midway");
  expect(seen.trips[0].note).toContain("market");
  await helper.patch(`/api/bus/trips/${morning}/riders/${kidId}`, { data: { status: "boarded" } });
});

test("location is shared by the helper on the trip; a new helper takes over", async () => {
  expect(
    (
      await helper.post(`/api/bus/trips/${morning}/location`, { data: { lat: 12.97, lng: 77.59 } })
    ).status(),
  ).toBe(200);
  expect(
    (
      await helper.post(`/api/bus/trips/${morning}/location`, { data: { lat: 200, lng: 77.59 } })
    ).status(),
  ).toBe(422);
  let seen = (await (await parent.get("/api/me/bus")).json()).items.find(
    (k: { id: string }) => k.id === kidId,
  );
  expect(seen.trips[0].location).toMatchObject({ lat: 12.97, lng: 77.59 });

  // The helper changes: the transport in-charge's login stands in for the new helper.
  const take = await transport.post("/api/bus/trips", {
    data: { routeId, direction: "to_school" },
  });
  expect(take.status()).toBe(200);
  expect((await take.json()).takenOver).toBe(true);
  expect(
    (
      await helper.post(`/api/bus/trips/${morning}/location`, { data: { lat: 12.9, lng: 77.5 } })
    ).status(),
  ).toBe(403);
  seen = (await (await parent.get("/api/me/bus")).json()).items.find(
    (k: { id: string }) => k.id === kidId,
  );
  expect(seen.trips[0].helper).toBe("Dinesh Patil");
  const live = (await (await transport.get("/api/bus/trips")).json()).items as {
    id: string;
    boarded: number;
  }[];
  expect(live.find((t) => t.id === morning)!.boarded).toBeGreaterThan(0);
});

test("ending the morning trip marks the children as reached school", async () => {
  expect((await transport.post(`/api/bus/trips/${morning}/finish`, { data: {} })).status()).toBe(
    200,
  );
  const trip = await (await transport.get(`/api/bus/trips/${morning}`)).json();
  expect(trip.status).toBe("ended");
  expect(trip.riders.find((r: { studentId: string }) => r.studentId === kidId).status).toBe(
    "at_school",
  );
  expect(
    (
      await transport.patch(`/api/bus/trips/${morning}/riders/${kidId}`, {
        data: { status: "boarded" },
      })
    ).status(),
  ).toBe(409);
});

test("evening trip cannot end while a child is on the bus", async () => {
  const start = await helper.post("/api/bus/trips", { data: { routeId, direction: "to_home" } });
  expect(start.status()).toBe(201);
  const id = (await start.json()).id as string;
  await helper.patch(`/api/bus/trips/${id}/riders/${kidId}`, { data: { status: "boarded" } });
  const early = await helper.post(`/api/bus/trips/${id}/finish`, { data: {} });
  expect(early.status()).toBe(409);
  expect((await early.json()).code).toBe("children_on_bus");
  await helper.patch(`/api/bus/trips/${id}/riders/${kidId}`, { data: { status: "dropped" } });
  expect((await helper.post(`/api/bus/trips/${id}/finish`, { data: {} })).status()).toBe(200);
  const seen = (await (await parent.get("/api/me/bus")).json()).items.find(
    (k: { id: string }) => k.id === kidId,
  );
  expect(seen.trips.map((t: { childStatus: string }) => t.childStatus)).toEqual([
    "at_school",
    "dropped",
  ]);
});
