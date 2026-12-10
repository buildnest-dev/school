import { expect, request as pwRequest, test, type APIRequestContext } from "@playwright/test";

/** The admission cell's full form, the hand-over to each desk, and who may see what. */
const PASSWORD = "ChangeMe#2026";
const base = "http://localhost:3000";

async function as(email: string): Promise<APIRequestContext> {
  const ctx = await pwRequest.newContext({ baseURL: base });
  const res = await ctx.post("/api/auth/login", { data: { email, password: PASSWORD } });
  expect(res.status(), `login ${email}`).toBe(200);
  return ctx;
}

test.describe.configure({ mode: "serial" });

let principal: APIRequestContext;
let accountant: APIRequestContext;
let librarian: APIRequestContext;
let transport: APIRequestContext;
let teacher: APIRequestContext;
let parent: APIRequestContext;
let enquiryId = "";
let studentId = "";

const FILE = {
  student: { motherTongue: "Hindi", category: "OBC", bloodGroup: "B+", aadhaarLast4: "4321" },
  academic: {
    admissionType: "transfer",
    previousSchool: "Little Stars School",
    previousClass: "4",
  },
  father: { name: "Ramesh Gupta", mobile: "9876500011", qualification: "B.Com" },
  mother: { name: "Sunita Gupta", mobile: "9876500022" },
  address: {
    permanent: "12 Station Road",
    district: "Dehradun",
    state: "Uttarakhand",
    pin: "248001",
  },
  medical: { allergy: "Peanuts", emergencyName: "Sunita Gupta", emergencyPhone: "9876500022" },
  documents: ["birth", "tc"],
  originalsVerified: true,
  office: { feeCategory: "Staff ward", remarks: "Good interaction" },
  transport: {
    required: true,
    pickupPoint: "Station Road crossing",
    pickupAddress: "12 Station Road",
    person1: { name: "Ramesh Gupta", relation: "Father", mobile: "9876500011" },
  },
};

test.beforeAll(async () => {
  [principal, accountant, librarian, transport, teacher, parent] = await Promise.all([
    as("principal@demo.test"),
    as("accountant@demo.test"),
    as("librarian@demo.test"),
    as("transport@demo.test"),
    as("teacher@demo.test"),
    as("parent@demo.test"),
  ]);
});

test("the full form is saved on the enquiry and can be read back and edited", async () => {
  const res = await principal.post("/api/admissions/enquiries", {
    data: {
      studentName: "Kabir Gupta",
      dob: "2016-03-02",
      gender: "male",
      guardianName: "Ramesh Gupta",
      guardianPhone: "9876500011",
      source: "walk-in",
      details: FILE,
    },
  });
  expect(res.status()).toBe(201);
  enquiryId = (await res.json()).id;
  const got = await (await principal.get(`/api/admissions/enquiries/${enquiryId}`)).json();
  expect(got.details.medical.allergy).toBe("Peanuts");
  expect(got.details.transport.required).toBe(true);

  const edit = await principal.patch(`/api/admissions/enquiries/${enquiryId}`, {
    data: { details: { ...FILE, office: { ...FILE.office, remarks: "Updated remark" } } },
  });
  expect(edit.status()).toBe(200);
  const again = await (await principal.get(`/api/admissions/enquiries/${enquiryId}`)).json();
  expect(again.details.office.remarks).toBe("Updated remark");
});

test("a bad Aadhaar entry is refused and nobody outside the office can read the file", async () => {
  const bad = await principal.post("/api/admissions/enquiries", {
    data: {
      studentName: "Bad Aadhaar",
      guardianName: "Some Parent",
      guardianPhone: "9876500033",
      details: { student: { aadhaarLast4: "123456789012" } },
    },
  });
  expect(bad.status()).toBe(422);
  expect((await accountant.get(`/api/admissions/enquiries/${enquiryId}`)).status()).toBe(403);
  expect((await parent.get(`/api/admissions/enquiries/${enquiryId}`)).status()).toBe(403);
});

test("admitting copies the file to the student and uses the bus choice from the form", async () => {
  for (const stage of ["documents", "review", "decision"]) {
    const r = await principal.patch(`/api/admissions/enquiries/${enquiryId}`, { data: { stage } });
    expect(r.status()).toBe(200);
  }
  const classes = (await (await principal.get("/api/classes")).json()) as {
    sections: { id: string }[];
  }[];
  const sectionId = classes.find((c) => c.sections.length)!.sections[0]!.id;
  // Make the demo teacher this section's class teacher so the class-teacher view can be checked.
  const staff = (await (await principal.get("/api/staff?pageSize=100")).json()).items as {
    id: string;
    email?: string;
    name: string;
  }[];
  const priya = staff.find((s) => s.name === "Priya Nair");
  if (priya)
    await principal.put(`/api/sections/${sectionId}/class-teacher`, {
      data: { staffId: priya.id },
    });

  const admit = await principal.post(`/api/admissions/enquiries/${enquiryId}/admit`, {
    data: { sectionId },
  });
  expect(admit.status()).toBe(201);
  studentId = (await admit.json()).id;
  const again = await principal.get(`/api/students/${studentId}`);
  const s = await again.json();
  expect(s.bloodGroup).toBe("B+");
  expect(s.category).toBe("OBC");
  expect(s.address).toContain("12 Station Road");
  // a closed file cannot be edited
  const late = await principal.patch(`/api/admissions/enquiries/${enquiryId}`, {
    data: { studentName: "Changed" },
  });
  expect(late.status()).toBe(409);
});

test("each desk sees only its own part of the file", async () => {
  const feed = async (c: APIRequestContext) =>
    (await (await c.get("/api/admissions/new-students")).json()) as {
      desk: string;
      items: { studentId: string; file: Record<string, unknown>; needsBus: boolean }[];
    };

  const acc = await feed(accountant);
  const a = acc.items.find((i) => i.studentId === studentId)!;
  expect(acc.desk).toBe("accountant");
  expect(a.file.office).toBeTruthy(); // fee category
  expect(a.file.medical).toBeUndefined();
  expect(a.file.documents).toBeUndefined();

  const lib = await feed(librarian);
  const l = lib.items.find((i) => i.studentId === studentId)!;
  expect(l.file.medical).toBeUndefined();
  expect(l.file.address).toBeUndefined();
  expect(l.file.father).toBeTruthy();

  const tr = await feed(transport);
  const t = tr.items.find((i) => i.studentId === studentId)!;
  expect(t.needsBus).toBe(true);
  expect(t.file.transport).toBeTruthy();
  expect(t.file.office).toBeUndefined(); // no fee notes for the bus desk
  expect(tr.items.every((i) => i.needsBus)).toBe(true);

  const tc = await feed(teacher);
  expect(tc.desk).toBe("teacher");
  const tcItem = tc.items.find((i) => i.studentId === studentId);
  if (tcItem) {
    expect(tcItem.file.medical).toBeTruthy();
    expect(tcItem.file.office).toBeUndefined();
  }
  expect((await parent.get("/api/admissions/new-students")).status()).toBe(403);
});

test("a bus rider from the form shows in the transport request list", async () => {
  const r = (await (await transport.get("/api/transport/requests")).json()) as {
    students: { id: string }[];
  };
  expect(r.students.some((x) => x.id === studentId)).toBe(true);
});
