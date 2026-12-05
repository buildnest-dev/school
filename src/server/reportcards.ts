import { effectiveScale } from "./boards";
import { prisma } from "./db";
import { computeResult, rankBy, type ExamResult, type GradeBand } from "./grading";

/** One part of a subject's total: a mid-term (scaled to its weight) or the final exam itself. */
export interface ScorePart {
  name: string;
  kind: string;
  /** Marks counted towards the total (a mid-term is scaled to its weight). */
  score: number | null;
  /** Marks this part can add to the total. */
  max: number;
  /** What the teacher entered, out of the exam's own full marks. */
  entered: number | null;
  enteredMax: number;
}

export interface StudentCard {
  studentId: string;
  name: string;
  admissionNo: string;
  rollNo: number;
  result: ExamResult;
  /** Rank within the section; only for students whose result is complete. */
  rank: number | null;
  /** Per subject: the parts that make up the total. */
  parts: Record<string, ScorePart[]>;
}

export interface SectionResults {
  exam: {
    id: string;
    name: string;
    /** For a final exam this already includes the marks its mid-terms add. */
    maxMarks: number;
    /** The final exam's own full marks, before any mid-term marks are added. */
    ownMaxMarks: number;
    passPercent: number;
    published: boolean;
    kind: string;
  };
  /** Mid-terms added into this exam's total (empty for a mid-term, or when there are none). */
  midTerms: { id: string; name: string; weight: number; maxMarks: number }[];
  boardCode: string;
  scale: GradeBand[];
  classLabel: string;
  cards: StudentCard[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Results for every active student of a section in one exam. Only marks from SUBMITTED mark
 * sheets count; draft marks are treated as not yet entered, so a card can never show numbers a
 * teacher has not signed off.
 *
 * For a final exam, every mid-term of the same year is added in: a mid-term out of 25 that is
 * worth 20 adds `score / 25 * 20` marks, and the total grows by 20. A subject whose mid-term marks
 * are not yet submitted stays incomplete, so a half-built total is never shown.
 */
export async function sectionResults(
  tenantId: string,
  examId: string,
  sectionId: string,
): Promise<SectionResults | null> {
  const [exam, section] = await Promise.all([
    prisma.exam.findFirst({ where: { id: examId, tenantId } }),
    prisma.section.findFirst({ where: { id: sectionId, tenantId }, include: { class: true } }),
  ]);
  if (!exam || !section) return null;

  const mids =
    exam.kind === "final"
      ? await prisma.exam.findMany({
          where: { tenantId, yearId: exam.yearId, kind: "mid" },
          orderBy: { name: "asc" },
        })
      : [];
  const examIds = [exam.id, ...mids.map((m) => m.id)];

  const [students, subjects, sheets, marks, grading] = await Promise.all([
    prisma.student.findMany({
      where: { tenantId, sectionId, status: "active" },
      orderBy: { name: "asc" },
    }),
    prisma.subject.findMany({
      where: { tenantId, classId: section.classId },
      orderBy: { name: "asc" },
    }),
    prisma.markSheet.findMany({
      where: { tenantId, examId: { in: examIds }, sectionId, status: "submitted" },
    }),
    prisma.mark.findMany({
      where: { tenantId, examId: { in: examIds }, student: { sectionId } },
    }),
    effectiveScale(tenantId, exam.boardId),
  ]);
  const submitted = new Set(sheets.map((s) => `${s.examId}|${s.subjectId}`));
  const score = new Map(marks.map((m) => [`${m.examId}|${m.studentId}|${m.subjectId}`, m.score]));
  const midWeights = mids.map((m) => ({
    ...m,
    weight: m.weightMarks ?? m.maxMarks,
  }));
  const totalMax = exam.maxMarks + midWeights.reduce((s, m) => s + m.weight, 0);

  const cards: StudentCard[] = students.map((st, i) => {
    const parts: Record<string, ScorePart[]> = {};
    const rows = subjects.map((sub) => {
      const list: ScorePart[] = [];
      let sum: number | null = 0;
      for (const m of midWeights) {
        const has = submitted.has(`${m.id}|${sub.id}`);
        const raw = has ? (score.get(`${m.id}|${st.id}|${sub.id}`) ?? null) : null;
        const counted = raw === null ? null : round2((raw / m.maxMarks) * m.weight);
        list.push({
          name: m.name,
          kind: "mid",
          score: counted,
          max: m.weight,
          entered: raw,
          enteredMax: m.maxMarks,
        });
        sum = sum === null || counted === null ? null : sum + counted;
      }
      const hasFinal = submitted.has(`${exam.id}|${sub.id}`);
      const rawFinal = hasFinal ? (score.get(`${exam.id}|${st.id}|${sub.id}`) ?? null) : null;
      list.push({
        name: exam.name,
        kind: exam.kind,
        score: rawFinal,
        max: exam.maxMarks,
        entered: rawFinal,
        enteredMax: exam.maxMarks,
      });
      sum = sum === null || rawFinal === null ? null : round2(sum + rawFinal);
      parts[sub.name] = list;
      return { subject: sub.name, score: sum };
    });
    return {
      studentId: st.id,
      name: st.name,
      admissionNo: st.admissionNo,
      rollNo: i + 1,
      result: computeResult(rows, totalMax, exam.passPercent, grading.scale),
      rank: null,
      parts,
    };
  });

  const complete = cards.filter((c) => c.result.result !== "incomplete");
  const ranks = rankBy(complete.map((c) => ({ id: c.studentId, total: c.result.total })));
  for (const c of cards) c.rank = ranks.get(c.studentId) ?? null;

  return {
    exam: {
      id: exam.id,
      name: exam.name,
      maxMarks: totalMax,
      ownMaxMarks: exam.maxMarks,
      passPercent: exam.passPercent,
      published: exam.published,
      kind: exam.kind,
    },
    midTerms: midWeights.map((m) => ({
      id: m.id,
      name: m.name,
      weight: m.weight,
      maxMarks: m.maxMarks,
    })),
    boardCode: grading.boardCode,
    scale: grading.scale,
    classLabel: `${section.class.name} ${section.name}`,
    cards,
  };
}
