import { MODULES, type ModuleField } from "@/config/modules";
import { HttpError } from "./auth";
import { isDemoSlug } from "./demo-data";
import { prisma } from "./db";
import { nextEmployeeNo } from "./staff";

/**
 * Fills the gaps that the first sample-data loader leaves, so that every screen of every role has
 * something to show: school logo, mid-terms, registers, polls, staff attendance and payslips,
 * stock, learning material, lesson plans, quizzes, achievements and so on. Everything is
 * fictional, runs only for the demonstration school, and can be run again: each part is skipped
 * when it is already there.
 */
const day = (offset: number) => {
  const t = Date.parse(new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10));
  return new Date(t + offset * 86_400_000);
};
const isoDay = (offset: number) => day(offset).toISOString().slice(0, 10);
const mix = (i: number, m: number) => ((i * 2654435761) >>> 0) % m;

const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="#1f3a2d"/><circle cx="60" cy="60" r="48" fill="none" stroke="#c8f169" stroke-width="3"/><text x="60" y="78" font-family="Georgia,serif" font-size="56" font-weight="700" text-anchor="middle" fill="#c8f169">D</text></svg>`;

function sampleValue(f: ModuleField, i: number): string {
  switch (f.type) {
    case "date":
      return isoDay(-(i + 1) * 2);
    case "time":
      return i % 2 ? "14:30" : "09:15";
    case "number":
      return String(i % 2 ? 450 : 120);
    case "select":
      return f.options?.[i % (f.options?.length || 1)] ?? "";
    case "link":
      return "https://example.com/demo-file";
    case "textarea":
      return "Sample entry for the demonstration school.";
    default:
      return ["Main gate", "Science block", "Playground", "Library"][i % 4]!;
  }
}

export async function loadDemoExtras(tenantId: string, userId: string, userName: string) {
  const tenant = await prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } });
  if (!isDemoSlug(tenant.slug))
    throw new HttpError(403, "not_demo", "Sample data can only be loaded into the demo school.");
  const done: string[] = [];
  const w = { tenantId };

  const [staff, sections, subjects, students, year] = await Promise.all([
    prisma.staff.findMany({
      where: { tenantId, status: "active" },
      orderBy: { employeeNo: "asc" },
    }),
    prisma.section.findMany({ where: w, include: { class: true } }),
    prisma.subject.findMany({ where: w }),
    prisma.student.findMany({
      where: { tenantId, status: "active", sectionId: { not: null } },
      orderBy: { admissionNo: "asc" },
    }),
    prisma.academicYear.findFirst({ where: { tenantId, current: true } }),
  ]);
  const teachers = staff.filter((s) => s.role === "teacher");
  const withStudents = sections.filter((s) => students.some((x) => x.sectionId === s.id));
  const subjectsOf = (classId: string) => subjects.filter((s) => s.classId === classId);

  // School logo (a simple monogram) so receipts, bills, report cards and ID cards carry one.
  if (
    !(await prisma.attachment.count({ where: { tenantId, entity: "brand", entityId: "logo" } }))
  ) {
    const bytes = Buffer.from(LOGO_SVG);
    await prisma.attachment.create({
      data: {
        tenantId,
        entity: "brand",
        entityId: "logo",
        name: "logo.svg",
        mime: "image/svg+xml",
        size: bytes.length,
        bytes,
        uploadedById: userId,
      },
    });
    done.push("logo");
  }

  // Mid-terms: the old "Unit Test 1" becomes the first mid-term; a second one is added. Both count
  // into the final exam's total.
  if (year && withStudents.length) {
    const first = await prisma.exam.findFirst({ where: { tenantId, name: "Unit Test 1" } });
    if (first && first.kind !== "mid")
      await prisma.exam.update({
        where: { id: first.id },
        data: { kind: "mid", weightMarks: 10 },
      });
    if (!(await prisma.exam.count({ where: { tenantId, name: "Mid-term 2" } }))) {
      const ex = await prisma.exam.create({
        data: {
          tenantId,
          yearId: year.id,
          name: "Mid-term 2",
          kind: "mid",
          maxMarks: 25,
          weightMarks: 10,
          approvedAt: day(-12),
          approvedById: userId,
          published: true,
          publishedAt: day(-10),
        },
      });
      const marks: {
        tenantId: string;
        examId: string;
        subjectId: string;
        studentId: string;
        score: number;
      }[] = [];
      const sheets: {
        tenantId: string;
        examId: string;
        sectionId: string;
        subjectId: string;
        status: string;
      }[] = [];
      for (const sec of withStudents) {
        const subs = subjectsOf(sec.classId).slice(0, 5);
        const kids = students.filter((s) => s.sectionId === sec.id);
        for (const sub of subs) {
          sheets.push({
            tenantId,
            examId: ex.id,
            sectionId: sec.id,
            subjectId: sub.id,
            status: "submitted",
          });
          kids.forEach((k, ki) =>
            marks.push({
              tenantId,
              examId: ex.id,
              subjectId: sub.id,
              studentId: k.id,
              score: 12 + mix(ki * 7 + subs.indexOf(sub), 13),
            }),
          );
        }
      }
      await prisma.mark.createMany({ data: marks });
      await prisma.markSheet.createMany({ data: sheets });
      done.push("mid-terms");
    }
  }

  // Registers: two entries in each, filled from the register's own field list.
  const haveModules = new Set(
    (
      await prisma.schoolRecord.findMany({
        where: w,
        select: { module: true },
        distinct: ["module"],
      })
    ).map((r) => r.module),
  );
  const records = MODULES.filter((m) => !haveModules.has(m.key)).flatMap((m) =>
    [0, 1].map((i) => {
      const data: Record<string, string> = {};
      for (const f of m.fields) if (!f.private) data[f.key] = sampleValue(f, i);
      const kid = students[(i * 3 + m.key.length) % students.length];
      const person = staff[(i + m.key.length) % staff.length];
      return {
        tenantId,
        module: m.key,
        title: `${m.titleLabel} ${i + 1}`,
        status: m.statuses[i === 0 ? 0 : m.statuses.length - 1]!,
        data: JSON.stringify(data),
        studentId: m.student && kid ? kid.id : null,
        staffId: m.staff && person ? person.id : null,
        onDate: data.date ? new Date(`${data.date}T00:00:00.000Z`) : null,
        createdById: userId,
        createdByName: userName,
      };
    }),
  );
  if (records.length) {
    await prisma.schoolRecord.createMany({ data: records });
    done.push(`registers (${records.length})`);
  }

  // Polls with a vote.
  if (!(await prisma.poll.count({ where: w }))) {
    const polls = await Promise.all(
      [
        ["Which day suits the annual day best?", ["Friday", "Saturday", "Sunday"], "all"],
        ["Should the school bus leave 10 minutes earlier?", ["Yes", "No", "No opinion"], "parents"],
        ["Pick the staff training topic", ["First aid", "Digital tools", "Child safety"], "staff"],
      ].map(([question, options, audience]) =>
        prisma.poll.create({
          data: {
            tenantId,
            question: question as string,
            options: JSON.stringify(options),
            audience: audience as string,
            createdById: userId,
          },
        }),
      ),
    );
    await prisma.pollVote.createMany({
      data: polls.map((p) => ({ tenantId, pollId: p.id, userId, choice: 1 })),
    });
    done.push("polls");
  }

  // Staff attendance for the last five weekdays, and pay: salary structure plus two paid months.
  if (!(await prisma.staffAttendance.count({ where: w })) && staff.length) {
    const rows = [];
    for (let d = 1; d <= 7; d++) {
      const date = day(-d);
      if ([0, 6].includes(date.getUTCDay())) continue;
      for (const [si, s] of staff.entries())
        rows.push({
          tenantId,
          staffId: s.id,
          date,
          status: mix(si * 13 + d, 12) === 0 ? "absent" : mix(si + d, 9) === 0 ? "late" : "present",
          markedBy: userName,
        });
    }
    await prisma.staffAttendance.createMany({ data: rows });
    done.push("staff attendance");
  }
  if (!(await prisma.salaryStructure.count({ where: w })) && staff.length) {
    const earnings = (i: number) => [
      { label: "Basic", rupees: 24000 + (i % 4) * 3000 },
      { label: "Allowance", rupees: 6000 },
    ];
    const deductions = [{ label: "Provident fund", rupees: 2400 }];
    await prisma.salaryStructure.createMany({
      data: staff.map((s, i) => ({
        tenantId,
        staffId: s.id,
        earnings: JSON.stringify(earnings(i)),
        deductions: JSON.stringify(deductions),
      })),
    });
    const month = (back: number) => {
      const d = new Date(Date.now() + 5.5 * 3600_000);
      d.setUTCMonth(d.getUTCMonth() - back, 1);
      return d.toISOString().slice(0, 7);
    };
    await prisma.payslip.createMany({
      data: [1, 2].flatMap((back) =>
        staff.map((s, i) => {
          const e = earnings(i);
          return {
            tenantId,
            staffId: s.id,
            month: month(back),
            earnings: JSON.stringify(e),
            deductions: JSON.stringify(deductions),
            netPaise: (e.reduce((a, x) => a + x.rupees, 0) - 2400) * 100,
            status: "paid",
            paidOn: day(-back * 30),
          };
        }),
      ),
    });
    done.push("pay");
  }

  // Stock.
  if (!(await prisma.stockItem.count({ where: w }))) {
    const items = await Promise.all(
      [
        ["Chalk boxes", "Stationery", "box", 40, 20],
        ["Whiteboard markers", "Stationery", "pcs", 8, 15],
        ["Notebooks", "Stationery", "pcs", 300, 100],
        ["First-aid kits", "Medical", "kit", 4, 2],
        ["Cleaning liquid", "Housekeeping", "litre", 12, 10],
      ].map(([name, category, unit, qty, minQty]) =>
        prisma.stockItem.create({
          data: {
            tenantId,
            name: name as string,
            category: category as string,
            unit: unit as string,
            qty: qty as number,
            minQty: minQty as number,
          },
        }),
      ),
    );
    await prisma.stockMove.createMany({
      data: items.map((it) => ({
        tenantId,
        itemId: it.id,
        change: it.qty,
        note: "Opening stock",
        byName: userName,
      })),
    });
    done.push("stock");
  }

  // Learning: materials, lesson plans, quizzes, messages, achievements, homework work, notice reads.
  const sec = withStudents[0];
  const sub = sec ? subjectsOf(sec.classId)[0] : undefined;
  if (sec && sub && teachers[0]) {
    if (!(await prisma.studyMaterial.count({ where: w }))) {
      await prisma.studyMaterial.createMany({
        data: [
          ["Chapter 1 notes", "Short notes with solved examples."],
          ["Practice worksheet", "Ten questions for revision."],
        ].map(([title, description]) => ({
          tenantId,
          sectionId: sec.id,
          subjectId: sub.id,
          title: title!,
          description: description!,
          link: "https://example.com/demo-notes.pdf",
          createdById: userId,
          authorName: teachers[0]!.name,
        })),
      });
      done.push("study material");
    }
    if (!(await prisma.lessonPlan.count({ where: w }))) {
      await prisma.lessonPlan.createMany({
        data: [
          ["Introduction and key terms", -3, "taught"],
          ["Worked examples", 2, "planned"],
          ["Revision and class test", 7, "planned"],
        ].map(([title, off, status]) => ({
          tenantId,
          sectionId: sec.id,
          subjectId: sub.id,
          title: title as string,
          objectives: "Students understand the topic and solve practice questions.",
          plannedOn: day(off as number),
          status: status as string,
          createdById: userId,
        })),
      });
      done.push("lesson plans");
    }
    if (!(await prisma.quiz.count({ where: w }))) {
      const quiz = await prisma.quiz.create({
        data: {
          tenantId,
          sectionId: sec.id,
          subjectId: sub.id,
          title: "Quick check: chapter 1",
          questions: JSON.stringify([
            { text: "2 + 2 = ?", options: ["3", "4", "5"], answer: 1, marks: 1 },
            { text: "10 / 2 = ?", options: ["2", "5", "10"], answer: 1, marks: 1 },
          ]),
          durationMin: 10,
          status: "open",
          createdById: userId,
          createdByName: teachers[0]!.name,
        },
      });
      const kid = students.find((s) => s.sectionId === sec.id);
      if (kid)
        await prisma.quizAttempt.create({
          data: {
            tenantId,
            quizId: quiz.id,
            studentId: kid.id,
            answers: JSON.stringify([1, 1]),
            score: 2,
            total: 2,
            submittedAt: day(-1),
          },
        });
      done.push("quiz");
    }
    const hw = await prisma.homework.findFirst({ where: { tenantId, sectionId: sec.id } });
    const kid = students.find((s) => s.sectionId === sec.id);
    if (hw && kid && !(await prisma.homeworkSubmission.count({ where: w })))
      await prisma.homeworkSubmission
        .create({
          data: {
            tenantId,
            homeworkId: hw.id,
            studentId: kid.id,
            text: "Done in my notebook, exercise 1 to 5.",
            checkedAt: day(-1),
            grade: "A",
            feedback: "Neat work.",
          },
        })
        .then(() => done.push("homework submissions"));
  }
  if (!(await prisma.teacherMessage.count({ where: w })) && students[0] && teachers[0]) {
    await prisma.teacherMessage.createMany({
      data: students.slice(0, 3).map((s, i) => ({
        tenantId,
        studentId: s.id,
        senderUserId: userId,
        senderName: teachers[i % teachers.length]!.name,
        body: "Please make sure the homework is completed before Monday.",
        reply: i === 0 ? "Thank you, we will." : "",
        repliedAt: i === 0 ? day(-1) : null,
      })),
    });
    done.push("teacher messages");
  }
  if (!(await prisma.achievement.count({ where: w })) && students.length > 3) {
    await prisma.achievement.createMany({
      data: [
        ["Inter-school quiz, first place", "academic"],
        ["100 m sprint, second place", "sports"],
        ["Drawing competition winner", "arts"],
        ["Tree plantation drive", "service"],
      ].map(([title, category], i) => ({
        tenantId,
        studentId: students[i]!.id,
        title: title!,
        category: category!,
        awardedOn: day(-5 - i * 6),
        note: "Congratulations!",
        createdById: userId,
      })),
    });
    done.push("achievements");
  }
  const notice = await prisma.notice.findFirst({
    where: { tenantId, status: "published" },
    orderBy: { createdAt: "desc" },
  });
  if (notice && !(await prisma.noticeAck.count({ where: w }))) {
    await prisma.noticeAck.create({
      data: { tenantId, noticeId: notice.id, userId, userName, at: day(-1) },
    });
    done.push("notice reads");
  }

  // A substitution (one teacher covering another) for the next school day.
  if (!(await prisma.substitution.count({ where: w })) && sec && teachers.length > 1) {
    await prisma.substitution
      .create({
        data: {
          tenantId,
          date: day(1),
          sectionId: sec.id,
          slot: 2,
          absentStaffId: teachers[0]!.id,
          coverStaffId: teachers[1]!.id,
          createdBy: userName,
        },
      })
      .then(() => done.push("substitution"))
      .catch(() => undefined);
  }

  // Certificates of every kind, so each design can be shown.
  const haveTypes = new Set(
    (await prisma.certificate.findMany({ where: w, select: { type: true } })).map((c) => c.type),
  );
  const extra = (["bonafide", "character", "transfer", "study"] as const).filter(
    (t) => !haveTypes.has(t),
  );
  for (const [i, t] of extra.entries()) {
    const stu = students[10 + i];
    if (!stu) break;
    await prisma.certificate.create({
      data: {
        tenantId,
        studentId: stu.id,
        type: t,
        status: "requested",
        purpose: "Demonstration",
        requestedById: userId,
        requestedByName: "Office",
      },
    });
    done.push(`certificate ${t}`);
  }

  // Bus: put the demo child (Aarav Test) on the first route so the parent's bus page has a child,
  // and the bus helper has children to mark.
  const route = await prisma.transportRoute.findFirst({
    where: w,
    orderBy: { name: "asc" },
    include: { stops: { orderBy: { sequence: "asc" } } },
  });
  const aarav = await prisma.student.findFirst({ where: { tenantId, name: "Aarav Test" } });
  if (
    route?.stops[0] &&
    aarav &&
    !(await prisma.studentTransport.count({ where: { studentId: aarav.id } }))
  ) {
    await prisma.studentTransport.create({
      data: { tenantId, studentId: aarav.id, routeId: route.id, stopId: route.stops[0].id },
    });
    done.push("bus: Aarav Test on the route");
  }

  // The demo parent login must have children to show. If Aarav Test's guardian already belongs to
  // another login, give the demo parent a guardian with no login yet, preferring brothers and
  // sisters who ride the bus, so fees, results and bus tracking all have something to show.
  const demoParent = await prisma.user.findUnique({ where: { email: "parent@demoschool.test" } });
  if (
    demoParent &&
    (await prisma.membership.count({ where: { userId: demoParent.id, tenantId } })) &&
    !(await prisma.guardian.count({ where: { tenantId, userId: demoParent.id } }))
  ) {
    const free = await prisma.guardian.findMany({
      where: { tenantId, userId: null },
      include: {
        students: {
          where: { status: "active" },
          select: { id: true, transport: { select: { id: true } } },
        },
      },
    });
    const score = (g: (typeof free)[number]) =>
      g.students.length * 10 + g.students.filter((s) => s.transport).length;
    const pick = free.filter((g) => g.students.length).sort((a, b) => score(b) - score(a))[0];
    if (pick) {
      await prisma.guardian.update({ where: { id: pick.id }, data: { userId: demoParent.id } });
      done.push(`demo parent linked to ${pick.name} (${pick.students.length} children)`);
    }
  }

  // Every staff login of the demo school gets a matching record in the staff register, so the
  // person shows in Staff, staff attendance and payroll like a real employee.
  const STAFF_KIND: Record<string, [string, string]> = {
    school_owner: ["other", "School owner"],
    principal: ["principal", "Principal"],
    vice_principal: ["vice_principal", "Vice principal"],
    admission_officer: ["admission_officer", "Admission officer"],
    hr: ["hr", "HR manager"],
    reception: ["reception", "Receptionist"],
    transport: ["admin", "Transport in-charge"],
    bus_helper: ["helper", "Bus helper"],
  };
  const logins = await prisma.membership.findMany({
    where: { tenantId, role: { in: Object.keys(STAFF_KIND) } },
    include: { user: true },
  });
  for (const m of logins) {
    if (!m.user.email.endsWith("@demoschool.test")) continue;
    if (await prisma.staff.count({ where: { tenantId, userId: m.userId } })) continue;
    const [role, designation] = STAFF_KIND[m.role]!;
    const emailTaken = await prisma.staff.count({ where: { tenantId, email: m.user.email } });
    await prisma.staff.create({
      data: {
        tenantId,
        employeeNo: await nextEmployeeNo(tenantId),
        name: m.user.name,
        role,
        designation,
        email: emailTaken ? undefined : m.user.email,
        joinedOn: new Date("2026-04-01"),
        status: "active",
        userId: m.userId,
      },
    });
    done.push(`staff record: ${m.user.name} (${designation})`);
  }

  await prisma.auditLog.create({
    data: { tenantId, userId, action: "demo.extras", entity: "tenant", entityId: tenantId },
  });
  return { added: done };
}

/** Meeting requests from the demo parent to the principal and a teacher, in different stages. */
export async function loadDemoMeetings(tenantId: string) {
  const parent = await prisma.membership.findFirst({
    where: { tenantId, role: "parent" },
    include: { user: true },
  });
  if (!parent) return 0;
  if (await prisma.meetingRequest.count({ where: { tenantId } })) return 0;
  const guardian = await prisma.guardian.findFirst({ where: { tenantId, userId: parent.userId } });
  const kid = guardian
    ? await prisma.student.findFirst({ where: { tenantId, guardianId: guardian.id } })
    : null;
  if (!kid) return 0;
  const teacher = await prisma.staff.findFirst({ where: { tenantId, role: "teacher" } });
  const base = {
    tenantId,
    studentId: kid.id,
    studentName: kid.name,
    parentUserId: parent.userId,
    parentName: parent.user.name,
  };
  await prisma.meetingRequest.createMany({
    data: [
      {
        ...base,
        withRole: "principal",
        withName: "Principal",
        reason: "Discuss progress report",
        date: day(3),
        time: "10:30 am",
        status: "requested",
      },
      {
        ...base,
        withRole: "teacher",
        staffId: teacher?.id,
        withName: teacher?.name ?? "Class teacher",
        reason: "Homework and attendance",
        date: day(2),
        time: "2:00 pm",
        status: "accepted",
      },
      {
        ...base,
        withRole: "principal",
        withName: "Principal",
        reason: "Fee instalment question",
        date: day(1),
        time: "9:00 am",
        status: "rescheduled",
        replyDate: day(4),
        replyTime: "11:00 am",
        replyNote: "Out of station tomorrow, can we meet on this day?",
      },
    ],
  });
  return 3;
}
