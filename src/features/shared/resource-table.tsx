"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { DataTable, type Column, type FilterDef } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/blocks";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { env } from "@/config/env";
import { useServices } from "@/hooks/use-services";
import { useSession } from "@/hooks/use-session";
import type { ResourceKey } from "@/services/types";
import type { ListParams, Role } from "@/types";
import { NewSchool } from "../platform/new-school";
import { SchoolActions } from "../platform/school-actions";
import { AddStudent } from "../school/add-student";
import { EnquiryActions } from "../school/admit";
import { FormNumberSetting } from "../school/form-number";
import { ExportData } from "./export-data";
import { StaffManage } from "../school/staff-actions";
import { ImportStudents } from "../school/student-import";
import { SalesDesk } from "../platform/desk";
import { TicketThread } from "./support";
import { BusRequests } from "../school/bus-requests";
import { AddBook, BookActions, LIBRARY_ROLES, LoanActions } from "../school/library-actions";
import { CertificateActions } from "../school/certificate-actions";
import {
  AddRoute,
  AddVehicle,
  RouteActions,
  TRANSPORT_ROLES,
  VehicleActions,
} from "../school/transport-actions";
import { fmtDate, fmtDateTime, prettyKey, rupees } from "./format";
import { ApiAction, QuickAdd } from "./quick-add";
import type { ScreenProps } from "./planned-screen";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface TableConfig {
  resource: ResourceKey;
  columns: Column<any>[];
  filters?: FilterDef[];
  searchPlaceholder: string;
  fixedFilters?: Record<string, string>;
  /** Navigate instead of opening the details dialog. */
  rowHref?: (row: any) => string;
  actions?: (role: Role, reload: () => void) => ReactNode;
  emptyHint?: string;
  /** Buttons under the details dialog; call done() after a change to reload the table. */
  detailActions?: (row: Record<string, unknown>, done: () => void, role: Role) => ReactNode;
  initialSort?: { key: string; order: "asc" | "desc" };
}

const badge = (key: string) =>
  function BadgeCell(r: any) {
    return <StatusBadge status={String(r[key] ?? "")} />;
  };
const date = (key: string) => (r: any) => fmtDate(r[key]);
const opts = (...v: string[]): FilterDef["options"] =>
  v.map((x) => ({ value: x, label: prettyKey(x.replace(/_/g, " ")) }));

const SCHOOL_ADMIN: Role[] = ["school_owner", "principal"];

/** Staff kinds the school can add here. Drivers and "other" get no login. */
const WITH_LOGIN = [
  "principal",
  "vice_principal",
  "admission_officer",
  "hr",
  "reception",
  "teacher",
  "accountant",
  "librarian",
  "admin",
  "helper",
];
const STAFF_LOGIN_ROLES = [
  { value: "principal", label: "Principal" },
  { value: "vice_principal", label: "Vice principal" },
  { value: "admission_officer", label: "Admission officer" },
  { value: "hr", label: "HR" },
  { value: "reception", label: "Reception" },
  { value: "teacher", label: "Teacher" },
  { value: "accountant", label: "Accountant" },
  { value: "librarian", label: "Librarian" },
  { value: "admin", label: "Transport in-charge" },
  { value: "helper", label: "Bus helper" },
  { value: "driver", label: "Driver (no login)" },
  { value: "other", label: "Other (no login)" },
];

/** One entry per list-style screen: resource, columns, filters. Add a screen = add an entry here. */
export const TABLES: Record<string, TableConfig> = {
  "platform-tenants": {
    resource: "tenants",
    searchPlaceholder: "Search schools",
    actions: (role, reload) =>
      role === "platform_admin" && env.dataSource === "api" ? (
        <NewSchool onCreated={reload} />
      ) : null,
    detailActions: (row, done) =>
      env.dataSource === "api" ? <SchoolActions id={String(row.id)} onDone={done} /> : null,
    columns: [
      { key: "name", header: "School", sortable: true },
      { key: "plan", header: "Plan", sortable: true },
      {
        key: "status",
        header: "Status",
        // "Trial" is a plan; a school that is not live yet is still being set up.
        render: (r) => (
          <StatusBadge status={r.status === "trial" ? "setting_up" : String(r.status)} />
        ),
      },
      { key: "campuses", header: "Campuses", sortable: true },
      {
        key: "students",
        header: "Students",
        sortable: true,
        render: (r) => r.students.toLocaleString("en-IN"),
      },
      {
        key: "createdAt",
        header: "Since",
        sortable: true,
        render: date("createdAt"),
        hideOnMobile: true,
      },
    ],
    filters: [
      {
        key: "status",
        label: "Status",
        options: [
          { value: "active", label: "Active" },
          { value: "trial", label: "Setting up" },
          { value: "suspended", label: "Suspended" },
        ],
      },
      { key: "plan", label: "Plan", options: opts("trial", "starter", "growth", "premium") },
    ],
  },
  "platform-onboarding": {
    resource: "onboarding",
    searchPlaceholder: "Search onboarding",
    actions: (role) =>
      role === "platform_admin" && env.dataSource === "api" ? <SalesDesk /> : null,
    columns: [
      { key: "tenant", header: "School", sortable: true },
      { key: "stage", header: "Current stage" },
      {
        key: "progressPct",
        header: "Progress",
        sortable: true,
        render: (r) => `${r.progressPct}%`,
      },
      { key: "owner", header: "Owner" },
      { key: "status", header: "Status", render: badge("status") },
    ],
    filters: [{ key: "status", label: "Status", options: opts("on_track", "blocked", "done") }],
  },
  "platform-subscriptions": {
    resource: "tenants",
    searchPlaceholder: "Search schools",
    columns: [
      { key: "name", header: "School", sortable: true },
      { key: "plan", header: "Plan", sortable: true },
      {
        key: "students",
        header: "Students used",
        sortable: true,
        render: (r) =>
          r.studentLimit
            ? `${r.students.toLocaleString("en-IN")} of ${r.studentLimit.toLocaleString("en-IN")}`
            : `${r.students.toLocaleString("en-IN")} (no limit)`,
      },
      {
        key: "usage",
        header: "Usage",
        render: (r) =>
          r.studentLimit ? `${Math.round((r.students / r.studentLimit) * 100)}%` : "-",
      },
      { key: "subscription", header: "Subscription", render: badge("subscription") },
    ],
    filters: [
      { key: "plan", label: "Plan", options: opts("trial", "starter", "growth", "premium") },
    ],
    emptyHint: "Pricing, billing periods and renewals are provided by the backend.",
  },
  "platform-support": {
    resource: "support",
    detailActions: (row, done) =>
      env.dataSource === "api" ? <TicketThread id={String(row.id)} team onChanged={done} /> : null,
    searchPlaceholder: "Search requests",
    columns: [
      { key: "subject", header: "Request", sortable: true },
      { key: "tenant", header: "School", sortable: true },
      { key: "priority", header: "Priority", render: badge("priority") },
      { key: "status", header: "Status", render: badge("status") },
      {
        key: "openedOn",
        header: "Opened",
        sortable: true,
        render: date("openedOn"),
        hideOnMobile: true,
      },
    ],
    filters: [
      { key: "status", label: "Status", options: opts("open", "in_progress", "closed") },
      { key: "priority", label: "Priority", options: opts("low", "normal", "high") },
    ],
  },
  "school-audit": {
    resource: "audit",
    searchPlaceholder: "Search history",
    initialSort: { key: "at", order: "desc" },
    columns: [
      { key: "at", header: "When", sortable: true, render: (r) => fmtDateTime(r.at) },
      { key: "actor", header: "Who", sortable: true },
      { key: "action", header: "What" },
      { key: "target", header: "On" },
      { key: "area", header: "Area", hideOnMobile: true },
    ],
    filters: [
      {
        key: "area",
        label: "Area",
        options: opts("notices", "fees", "attendance", "certificates", "settings", "rollover"),
      },
    ],
  },
  "school-students": {
    resource: "students",
    searchPlaceholder: "Search by name, class or guardian",
    actions: (role, reload) =>
      SCHOOL_ADMIN.includes(role) && env.dataSource === "api" ? (
        <div className="flex flex-wrap gap-2">
          <ImportStudents onImported={reload} />
          <AddStudent onCreated={reload} />
        </div>
      ) : null,
    rowHref: (r) => `/school/students/${r.id}`,
    columns: [
      { key: "name", header: "Student", sortable: true },
      { key: "classSection", header: "Class", sortable: true },
      { key: "admissionNo", header: "Admission no.", hideOnMobile: true },
      { key: "guardian", header: "Guardian", hideOnMobile: true },
      { key: "feeStatus", header: "Fees", render: badge("feeStatus") },
      {
        key: "attendancePct",
        header: "Attendance",
        sortable: true,
        render: (r) => `${r.attendancePct}%`,
      },
      { key: "status", header: "Status", render: badge("status") },
    ],
    filters: [
      { key: "status", label: "Status", options: opts("active", "pending", "transferred") },
      ...(env.dataSource === "api"
        ? []
        : [{ key: "feeStatus", label: "Fees", options: opts("paid", "partial", "overdue") }]),
    ],
  },
  "school-admissions": {
    resource: "enquiries",
    actions: (_role, reload) =>
      env.dataSource === "api" ? (
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/school/admissions/new">New admission</Link>
          </Button>
          <FormNumberSetting onSaved={reload} />
          <QuickAdd
            label="Quick enquiry"
            title="Add an admission enquiry"
            endpoint="/admissions/enquiries"
            onCreated={reload}
            fields={[
              { key: "studentName", label: "Child's name" },
              { key: "guardianName", label: "Parent's name" },
              { key: "guardianPhone", label: "Phone (10 digits)" },
              { key: "guardianEmail", label: "Email", required: false },
              {
                key: "source",
                label: "How they reached you",
                type: "select",
                options: opts("walk-in", "phone", "website", "referral", "other"),
              },
              { key: "notes", label: "Notes", type: "textarea", required: false },
            ]}
          />
        </div>
      ) : null,
    searchPlaceholder: "Search enquiries",
    detailActions: (row, done, role) =>
      env.dataSource === "api" ? <EnquiryActions row={row} done={done} role={role} /> : null,
    columns: [
      { key: "formNo", header: "Form no" },
      { key: "studentName", header: "Child", sortable: true },
      { key: "applyingFor", header: "Applying for", sortable: true },
      { key: "guardian", header: "Guardian", hideOnMobile: true },
      { key: "source", header: "Source", hideOnMobile: true },
      { key: "stage", header: "Stage", render: badge("stage") },
      { key: "createdAt", header: "Received", sortable: true, render: date("createdAt") },
    ],
    filters: [
      {
        key: "stage",
        label: "Stage",
        options: opts("new", "documents", "review", "decision", "enrolled", "declined"),
      },
    ],
    emptyHint: "New enquiries from the website and walk-ins appear here.",
  },
  "school-staff": {
    resource: "staff",
    searchPlaceholder: "Search staff",
    actions: (role, reload) =>
      (SCHOOL_ADMIN.includes(role) || role === "hr") && env.dataSource === "api" ? (
        <QuickAdd
          label="Add staff"
          title="Add a staff member"
          description="After adding, open the person and create their login so they can sign in."
          endpoint="/staff"
          onCreated={reload}
          fields={[
            { key: "name", label: "Full name" },
            {
              key: "role",
              label: "Role",
              type: "select",
              // HR keeps staff records but cannot add a principal (the server refuses it too).
              options:
                role === "hr"
                  ? STAFF_LOGIN_ROLES.filter((o) => o.value !== "principal")
                  : STAFF_LOGIN_ROLES,
            },
            { key: "phone", label: "Phone (10 digits)", required: false },
            { key: "email", label: "Email", required: false },
            { key: "department", label: "Department", required: false },
          ]}
        />
      ) : null,
    detailActions: (row, done, role) => (
      <>
        {(SCHOOL_ADMIN.includes(role) || role === "hr") && env.dataSource === "api" ? (
          <StaffManage row={row} done={done} />
        ) : null}
        {env.dataSource === "api" &&
        SCHOOL_ADMIN.includes(role) &&
        !row.hasLogin &&
        row.status === "active" &&
        WITH_LOGIN.includes(String(row.role)) ? (
          <QuickAdd
            label="Create login"
            title={`Login for ${String(row.name)}`}
            description="An invite is e-mailed. They choose their own password. Use an email that no one else at the school uses."
            endpoint={`/staff/${row.id}/login`}
            onCreated={done}
            fields={[{ key: "email", label: "Their email" }]}
          />
        ) : row.hasLogin ? (
          <div className="mt-4 grid gap-2">
            <p className="text-muted text-sm">This person already has a login.</p>
            {env.dataSource === "api" && SCHOOL_ADMIN.includes(role) ? (
              <ApiAction
                label="Resend invite"
                method="POST"
                endpoint={`/staff/${row.id}/invite`}
                success="Invite sent again by e-mail."
                onDone={done}
              />
            ) : null}
          </div>
        ) : null}
      </>
    ),
    columns: [
      { key: "name", header: "Name", sortable: true },
      { key: "role", header: "Role", sortable: true },
      { key: "department", header: "Department", sortable: true },
      { key: "phone", header: "Phone", hideOnMobile: true },
      { key: "status", header: "Status", render: badge("status") },
    ],
    filters: [{ key: "status", label: "Status", options: opts("active", "on_leave", "inactive") }],
  },
  "school-leave": {
    resource: "leaves",
    searchPlaceholder: "Search leave requests",
    columns: [
      { key: "staffName", header: "Staff", sortable: true },
      { key: "type", header: "Type" },
      { key: "from", header: "From", sortable: true, render: date("from") },
      { key: "to", header: "To", render: date("to") },
      { key: "status", header: "Status", render: badge("status") },
    ],
    filters: [{ key: "status", label: "Status", options: opts("pending", "approved", "rejected") }],
  },
  "school-campuses": {
    resource: "campuses",
    searchPlaceholder: "Search campuses",
    columns: [
      { key: "name", header: "Campus", sortable: true },
      { key: "principal", header: "Principal" },
      { key: "students", header: "Students", sortable: true },
      { key: "status", header: "Status", render: badge("status") },
    ],
  },
  "school-notices": {
    resource: "notices",
    searchPlaceholder: "Search notices",
    actions: (role) =>
      SCHOOL_ADMIN.includes(role) ? (
        <Button asChild>
          <Link href="/school/notices/new">Compose notice</Link>
        </Button>
      ) : null,
    columns: [
      { key: "title", header: "Notice", sortable: true },
      { key: "audience", header: "Audience", hideOnMobile: true },
      { key: "status", header: "Status", render: badge("status") },
      { key: "publishedOn", header: "Published", sortable: true, render: date("publishedOn") },
      { key: "author", header: "By", hideOnMobile: true },
    ],
    filters: [{ key: "status", label: "Status", options: opts("published", "draft") }],
  },
  "school-queries": {
    resource: "queries",
    searchPlaceholder: "Search queries",
    detailActions: (row, done) =>
      env.dataSource === "api" ? (
        <div className="flex flex-wrap gap-2">
          <QuickAdd
            label="Reply"
            title="Reply to the parent"
            endpoint={`/parent-queries/${row.id}`}
            method="PATCH"
            variant="ghost"
            onCreated={done}
            fields={[{ key: "reply", label: "Your reply", type: "textarea" }]}
          />
          {row.status === "open" && (
            <ApiAction
              label="Take it"
              method="PATCH"
              endpoint={`/parent-queries/${row.id}`}
              body={{ status: "in_progress" }}
              onDone={done}
            />
          )}
          {row.status !== "resolved" && (
            <ApiAction
              label="Mark resolved"
              method="PATCH"
              endpoint={`/parent-queries/${row.id}`}
              body={{ status: "resolved" }}
              variant="primary"
              onDone={done}
            />
          )}
        </div>
      ) : null,
    columns: [
      { key: "subject", header: "Query", sortable: true },
      { key: "parent", header: "Parent" },
      { key: "assignedTo", header: "Handled by" },
      { key: "status", header: "Status", render: badge("status") },
      {
        key: "openedOn",
        header: "Opened",
        sortable: true,
        render: date("openedOn"),
        hideOnMobile: true,
      },
    ],
    filters: [{ key: "status", label: "Status", options: opts("open", "in_progress", "resolved") }],
  },
  "school-events": {
    resource: "eventPlans",
    searchPlaceholder: "Search events",
    actions: (role, reload) =>
      SCHOOL_ADMIN.includes(role) && env.dataSource === "api" ? (
        <QuickAdd
          label="Add event"
          title="Add an event"
          endpoint="/events"
          onCreated={reload}
          fields={[
            { key: "name", label: "Event name" },
            { key: "date", label: "Date", type: "date" },
            { key: "owner", label: "Who is in charge" },
            { key: "budget", label: "Budget (rupees)", type: "number", required: false },
          ]}
        />
      ) : null,
    detailActions: (row, done) =>
      env.dataSource === "api" ? (
        <div className="flex flex-wrap gap-2">
          {["planning", "confirmed", "done"]
            .filter((x) => x !== row.status)
            .map((x) => (
              <ApiAction
                key={x}
                label={`Mark ${x}`}
                method="PATCH"
                endpoint={`/events/${row.id}`}
                body={{ status: x }}
                onDone={done}
              />
            ))}
        </div>
      ) : null,
    columns: [
      { key: "name", header: "Event", sortable: true },
      { key: "date", header: "Date", sortable: true, render: date("date") },
      { key: "owner", header: "Owner" },
      { key: "budget", header: "Budget", sortable: true, render: (r) => rupees(r.budget) },
      { key: "status", header: "Status", render: badge("status") },
    ],
    filters: [{ key: "status", label: "Status", options: opts("planning", "confirmed", "done") }],
  },
  "school-exams": {
    resource: "exams",
    searchPlaceholder: "Search the datesheet",
    actions: (role, reload) =>
      SCHOOL_ADMIN.includes(role) && env.dataSource === "api" ? (
        <QuickAdd
          label="Add exam"
          title="Add to the datesheet"
          endpoint="/exams/datesheet"
          onCreated={reload}
          fields={[
            { key: "date", label: "Date", type: "date" },
            { key: "subject", label: "Subject" },
            { key: "classSection", label: "Class", placeholder: "Class 8 A" },
            {
              key: "kind",
              label: "Type",
              type: "select",
              options: ["Written", "Practical", "Oral"].map((x) => ({ value: x, label: x })),
            },
            { key: "room", label: "Room", required: false },
          ]}
        />
      ) : null,
    detailActions: (row, done) =>
      env.dataSource === "api" ? (
        <ApiAction
          label="Remove from datesheet"
          method="DELETE"
          endpoint={`/exams/datesheet/${row.id}`}
          onDone={done}
        />
      ) : null,
    columns: [
      { key: "date", header: "Date", sortable: true, render: date("date") },
      { key: "subject", header: "Subject", sortable: true },
      { key: "classSection", header: "Class" },
      { key: "kind", header: "Type", hideOnMobile: true },
      { key: "room", header: "Room" },
    ],
  },
  "school-fee-structure": {
    resource: "feeHeads",
    searchPlaceholder: "Search fee heads",
    columns: [
      { key: "name", header: "Fee head", sortable: true },
      { key: "classRange", header: "Applies to" },
      { key: "amount", header: "Amount", sortable: true, render: (r) => rupees(r.amount) },
      { key: "frequency", header: "Charged" },
    ],
  },
  "school-vendors": {
    resource: "vendors",
    searchPlaceholder: "Search vendors",
    actions: (role, reload) =>
      (SCHOOL_ADMIN.includes(role) || role === "accountant") && env.dataSource === "api" ? (
        <QuickAdd
          label="Add vendor"
          title="Add a vendor"
          endpoint="/vendors"
          onCreated={reload}
          fields={[
            { key: "name", label: "Vendor name" },
            { key: "category", label: "What they supply", placeholder: "Stationery, uniforms…" },
            { key: "contact", label: "Phone or e-mail", required: false },
          ]}
        />
      ) : null,
    detailActions: (row, done) =>
      env.dataSource === "api" ? (
        <ApiAction
          label={row.status === "active" ? "Mark inactive" : "Mark active"}
          method="PATCH"
          endpoint={`/vendors/${row.id}`}
          body={{ status: row.status === "active" ? "inactive" : "active" }}
          onDone={done}
        />
      ) : null,
    columns: [
      { key: "name", header: "Vendor", sortable: true },
      { key: "category", header: "Category", sortable: true },
      { key: "contact", header: "Contact", hideOnMobile: true },
      { key: "status", header: "Status", render: badge("status") },
    ],
  },
  "school-certificates": {
    resource: "certificateRequests",
    searchPlaceholder: "Search requests",
    detailActions: (row, done) => <CertificateActions row={row} onDone={done} />,
    actions: (role) =>
      SCHOOL_ADMIN.includes(role) ? (
        <Button asChild>
          <Link href="/school/certificates/new">Generate certificate</Link>
        </Button>
      ) : null,
    columns: [
      { key: "studentName", header: "Student", sortable: true },
      { key: "type", header: "Certificate", sortable: true },
      { key: "classSection", header: "Class", hideOnMobile: true },
      { key: "requestedBy", header: "Requested by", hideOnMobile: true },
      { key: "status", header: "Status", render: badge("status") },
      { key: "requestedOn", header: "Requested", sortable: true, render: date("requestedOn") },
    ],
    filters: [
      {
        key: "status",
        label: "Status",
        options: opts("pending", "approved", "issued", "rejected"),
      },
      {
        key: "type",
        label: "Type",
        options: opts("Transfer", "Bonafide", "Character", "Study", "School leaving"),
      },
    ],
  },
  "school-certificate-register": {
    resource: "issueRegister",
    searchPlaceholder: "Search the register",
    detailActions: (row, done) => <CertificateActions row={row} onDone={done} />,
    columns: [
      { key: "certNo", header: "Certificate no.", sortable: true },
      { key: "type", header: "Type" },
      { key: "studentName", header: "Student", sortable: true },
      { key: "issuedOn", header: "Issued", sortable: true, render: date("issuedOn") },
      { key: "status", header: "Status", render: badge("status") },
    ],
    filters: [{ key: "status", label: "Status", options: opts("issued", "reissued", "cancelled") }],
  },
  "school-library": {
    resource: "books",
    searchPlaceholder: "Search by title, author or ISBN",
    actions: (role, reload) =>
      LIBRARY_ROLES.includes(role) && env.dataSource === "api" ? (
        <AddBook onCreated={reload} />
      ) : null,
    detailActions: (row, done, role) =>
      LIBRARY_ROLES.includes(role) && env.dataSource === "api" ? (
        <BookActions row={row} done={done} />
      ) : null,
    columns: [
      { key: "title", header: "Title", sortable: true },
      { key: "author", header: "Author", sortable: true },
      { key: "isbn", header: "ISBN", hideOnMobile: true },
      { key: "copies", header: "Copies", sortable: true },
      {
        key: "available",
        header: "Available",
        sortable: true,
        render: (r) => (r.available === 0 ? <StatusBadge status="unavailable" /> : r.available),
      },
    ],
  },
  "school-library-loans": {
    resource: "loans",
    searchPlaceholder: "Search loans",
    detailActions: (row, done, role) =>
      LIBRARY_ROLES.includes(role) && env.dataSource === "api" ? (
        <LoanActions row={row} done={done} role={role} />
      ) : null,
    columns: [
      { key: "book", header: "Book", sortable: true },
      { key: "member", header: "Member" },
      { key: "issued", header: "Issued", render: date("issued"), hideOnMobile: true },
      { key: "due", header: "Due", sortable: true, render: date("due") },
      { key: "status", header: "Status", render: badge("status") },
    ],
    filters: [{ key: "status", label: "Status", options: opts("issued", "overdue", "returned") }],
  },
  "school-transport": {
    resource: "vehicles",
    searchPlaceholder: "Search vehicles",
    actions: (role, reload) =>
      TRANSPORT_ROLES.includes(role) && env.dataSource === "api" ? (
        <AddVehicle onCreated={reload} />
      ) : null,
    detailActions: (row, done, role) =>
      TRANSPORT_ROLES.includes(role) && env.dataSource === "api" ? (
        <VehicleActions row={row} done={done} />
      ) : null,
    columns: [
      { key: "regNo", header: "Registration", sortable: true },
      { key: "route", header: "Route" },
      { key: "driver", header: "Driver" },
      { key: "capacity", header: "Seats", sortable: true },
      { key: "status", header: "Status", render: badge("status") },
    ],
  },
  "school-routes": {
    resource: "routes",
    searchPlaceholder: "Search routes",
    actions: (role, reload) =>
      TRANSPORT_ROLES.includes(role) && env.dataSource === "api" ? (
        <div className="flex flex-wrap gap-2">
          <AddRoute onCreated={reload} />
          <BusRequests onChanged={reload} />
        </div>
      ) : null,
    detailActions: (row, done, role) =>
      TRANSPORT_ROLES.includes(role) && env.dataSource === "api" ? (
        <RouteActions row={row} done={done} />
      ) : null,
    columns: [
      { key: "name", header: "Route", sortable: true },
      { key: "stops", header: "Stops", sortable: true },
      { key: "students", header: "Students", sortable: true },
      { key: "vehicle", header: "Vehicle" },
    ],
    emptyHint: "Live GPS tracking is not connected.",
  },
  "teacher-notices": { ...noticeTable() },
  "parent-notices": { ...noticeTable() },
  "student-notices": { ...noticeTable() },
};

function noticeTable(): TableConfig {
  return {
    resource: "notices",
    searchPlaceholder: "Search notices",
    fixedFilters: { status: "published" },
    columns: [
      { key: "title", header: "Notice", sortable: true },
      { key: "audience", header: "For", hideOnMobile: true },
      { key: "publishedOn", header: "Published", sortable: true, render: date("publishedOn") },
      { key: "author", header: "From", hideOnMobile: true },
    ],
  };
}

/** Who may download a whole list: the school head, the office and HR. */
const EXPORT_ROLES = [
  "school_owner",
  "principal",
  "vice_principal",
  "admission_officer",
  "hr",
  "accountant",
];

export function ResourceTableScreen({ screen }: ScreenProps) {
  const cfg = TABLES[screen.id];
  const services = useServices();
  const { user } = useSession();
  const router = useRouter();
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // the search, sort and filters on screen, so Download gives the same list
  const shown = useRef<ListParams | null>(null);
  if (!cfg || !user) return null;
  const canExport =
    env.dataSource === "api" && screen.area === "school" && EXPORT_ROLES.includes(user.role);
  const svc = services.resource(cfg.resource);
  return (
    <>
      <PageHeader
        title={screen.title}
        description={screen.description}
        actions={
          <div className="flex flex-wrap gap-2">
            {cfg.actions?.(user.role, () => setReloadKey((k) => k + 1))}
            {canExport ? (
              <ExportData
                title={screen.title}
                filename={screen.id}
                load={async () => {
                  const all: Record<string, unknown>[] = [];
                  for (let page = 1; page <= 50; page++) {
                    const r = await svc.list({
                      ...shown.current,
                      page,
                      pageSize: 100,
                      filters: { ...shown.current?.filters, ...cfg.fixedFilters },
                    });
                    all.push(...(r.items as unknown as Record<string, unknown>[]));
                    if (all.length >= r.total || !r.items.length) break;
                  }
                  return all;
                }}
              />
            ) : null}
          </div>
        }
      />
      <DataTable
        caption={screen.title}
        columns={cfg.columns}
        filters={cfg.filters}
        searchPlaceholder={cfg.searchPlaceholder}
        emptyHint={cfg.emptyHint}
        initialSort={cfg.initialSort}
        reloadKey={reloadKey}
        onQuery={(p) => {
          shown.current = p;
        }}
        load={(p) => svc.list({ ...p, filters: { ...p.filters, ...cfg.fixedFilters } })}
        onRowClick={(row) =>
          cfg.rowHref
            ? router.push(cfg.rowHref(row))
            : setDetail(row as unknown as Record<string, unknown>)
        }
      />
      <Dialog
        open={detail !== null}
        onOpenChange={(o) => !o && setDetail(null)}
        title="Details"
        description={screen.title}
      >
        <dl className="grid gap-2 text-sm">
          {detail
            ? Object.entries(detail)
                .filter(([k]) => k !== "id")
                .map(([k, v]) => (
                  <div key={k} className="border-line flex justify-between gap-4 border-b pb-2">
                    <dt className="text-muted">{prettyKey(k)}</dt>
                    <dd className="text-right font-medium">
                      {typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)
                        ? new Date(v).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : String(v ?? "—")}
                    </dd>
                  </div>
                ))
            : null}
        </dl>
        {detail
          ? cfg.detailActions?.(
              detail,
              () => {
                setDetail(null);
                setReloadKey((k) => k + 1);
              },
              user.role,
            )
          : null}
      </Dialog>
    </>
  );
}

// In sample mode the library desk shows the loans list; the live app replaces it with the desk.
TABLES["school-library-desk"] = TABLES["school-library-loans"]!;
