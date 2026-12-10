import "dotenv/config";
﻿import { PrismaClient, Role, LeadStatus, CallOutcome, FollowUpStatus, DocumentStatus, DocumentType, ApplicationStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function rand(seed: number) {
  // simple deterministic LCG
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

const r = rand(42);
const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
const phone = () => `9${Math.floor(100000000 + r() * 899999999)}`;
const names = ["Aarav Sharma","Priya Patel","Rahul Verma","Sneha Reddy","Vikram Singh","Anita Gupta","Kiran Kumar","Meera Nair","Arjun Das","Pooja Iyer","Suresh Rao","Divya Menon","Rohit Joshi","Kavita Shah","Amit Mishra","Neha Kapoor","Sanjay Pillai","Ritu Agarwal","Manish Tiwari","Deepa Bhat","Nikhil Jain","Swati Kulkarni","Vivek Pandey","Lakshmi Devi","Harish Chandra"];
const cities = ["Mumbai","Delhi","Bengaluru","Hyderabad","Chennai","Pune","Ahmedabad","Kolkata","Jaipur","Surat"];
const sources = ["Website","Walk-in","Referral","Facebook","Google Ads","Partner"];

async function main() {
  console.log("Seeding...");
  const adminHash = await bcrypt.hash("Admin@123", 10);
  const staffHash = await bcrypt.hash("Staff@123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: { name: "Admin User", passwordHash: adminHash, role: Role.ADMIN, isActive: true },
    create: { name: "Admin User", email: "admin@demo.com", phone: "9000000000", passwordHash: adminHash, role: Role.ADMIN, isActive: true },
  });

  const staffUsers = [] as { id: string; name: string; email: string }[];
  for (let i = 1; i <= 20; i++) {
    const email = `staff${i}@demo.com`;
    const u = await prisma.user.upsert({
      where: { email },
      update: { name: `Staff ${i}`, passwordHash: staffHash, role: Role.STAFF, isActive: true },
      create: { name: `Staff ${i}`, email, phone: phone(), passwordHash: staffHash, role: Role.STAFF, isActive: true },
    });
    staffUsers.push({ id: u.id, name: u.name, email: u.email });
  }

  // Banks
  const bankData = [
    { name: "HDFC Bank", code: "HDFC" },
    { name: "ICICI Bank", code: "ICICI" },
    { name: "State Bank of India", code: "SBI" },
    { name: "Axis Bank", code: "AXIS" },
    { name: "Kotak Mahindra Bank", code: "KOTAK" },
  ];
  const banks = [] as { id: string; name: string }[];
  for (const b of bankData) {
    const bank = await prisma.bank.upsert({ where: { name: b.name }, update: { code: b.code, isActive: true }, create: { ...b, isActive: true } });
    banks.push({ id: bank.id, name: bank.name });
  }

  // Schemes (10)
  const schemeDefs = [
    { bank: "HDFC Bank", name: "Personal Loan Plus", rate: 10.5, min: 50000, max: 2500000, tmin: 12, tmax: 60, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.SALARY_SLIP, DocumentType.BANK_STATEMENT] },
    { bank: "HDFC Bank", name: "Home Loan Express", rate: 8.6, min: 500000, max: 10000000, tmin: 60, tmax: 240, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.SALARY_SLIP, DocumentType.BANK_STATEMENT, DocumentType.ADDRESS_PROOF] },
    { bank: "ICICI Bank", name: "Quick Personal Loan", rate: 11.2, min: 75000, max: 2000000, tmin: 12, tmax: 60, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.SALARY_SLIP] },
    { bank: "ICICI Bank", name: "Business Growth Loan", rate: 14.0, min: 200000, max: 5000000, tmin: 12, tmax: 84, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.BANK_STATEMENT, DocumentType.ITR] },
    { bank: "State Bank of India", name: "SBI Xpress Credit", rate: 11.5, min: 25000, max: 1500000, tmin: 6, tmax: 72, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.SALARY_SLIP, DocumentType.BANK_STATEMENT] },
    { bank: "State Bank of India", name: "SBI Home Loan", rate: 8.5, min: 300000, max: 15000000, tmin: 60, tmax: 360, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.SALARY_SLIP, DocumentType.BANK_STATEMENT, DocumentType.ADDRESS_PROOF] },
    { bank: "Axis Bank", name: "Axis Personal Power", rate: 10.99, min: 100000, max: 3000000, tmin: 12, tmax: 60, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.SALARY_SLIP, DocumentType.BANK_STATEMENT] },
    { bank: "Axis Bank", name: "Axis Car Loan", rate: 9.25, min: 100000, max: 2000000, tmin: 12, tmax: 84, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.BANK_STATEMENT, DocumentType.PHOTO] },
    { bank: "Kotak Mahindra Bank", name: "Kotak Personal Loan", rate: 10.75, min: 50000, max: 2500000, tmin: 12, tmax: 60, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.SALARY_SLIP] },
    { bank: "Kotak Mahindra Bank", name: "Kotak SME Loan", rate: 13.5, min: 300000, max: 7500000, tmin: 12, tmax: 96, docs: [DocumentType.PAN, DocumentType.AADHAAR, DocumentType.BANK_STATEMENT, DocumentType.ITR, DocumentType.ADDRESS_PROOF] },
  ];
  const schemes = [] as { id: string; bankId: string; name: string; requiredDocuments: DocumentType[]; minAmount: any; maxAmount: any }[];
  for (const s of schemeDefs) {
    const bank = banks.find(b => b.name === s.bank)!;
    const existing = await prisma.loanScheme.findFirst({ where: { bankId: bank.id, name: s.name } });
    const data = {
      bankId: bank.id, name: s.name, interestRate: s.rate, minAmount: s.min, maxAmount: s.max,
      tenureMinMonths: s.tmin, tenureMaxMonths: s.tmax, processingFeePct: 1.0, requiredDocuments: s.docs, isActive: true,
    };
    const scheme = existing ? await prisma.loanScheme.update({ where: { id: existing.id }, data }) : await prisma.loanScheme.create({ data });
    schemes.push({ id: scheme.id, bankId: bank.id, name: scheme.name, requiredDocuments: scheme.requiredDocuments, minAmount: scheme.minAmount, maxAmount: scheme.maxAmount });
  }

  // Targets for today (IST) - store as UTC midnight for the IST date
  const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
  const todayDate = new Date(`${todayKey}T00:00:00.000Z`); // stored as date-only
  for (const s of staffUsers) {
    await prisma.dailyTarget.upsert({
      where: { userId_date: { userId: s.id, date: todayDate } },
      update: { targetCount: 100 },
      create: { userId: s.id, date: todayDate, targetCount: 100 },
    });
  }

  // Only seed leads if none exist (safe re-run / don't duplicate 3000)
  const leadCount = await prisma.lead.count();
  if (leadCount === 0) {
    console.log("Creating leads...");
    const statuses: LeadStatus[] = ["NEW","ASSIGNED","CONTACTED","INTERESTED","NOT_INTERESTED","FOLLOW_UP","CONVERTED","CLOSED"];
    const leadsData = Array.from({ length: 3000 }).map((_, i) => {
      const status = i < 200 ? "NEW" : i < 1200 ? pick(["ASSIGNED","CONTACTED","FOLLOW_UP","INTERESTED"] as LeadStatus[]) : pick(statuses);
      const assignee = status === "NEW" ? null : pick(staffUsers).id;
      return {
        name: `${pick(names)} ${String.fromCharCode(65 + (i % 26))}`,
        phone: phone(),
        email: `lead${i + 1}@example.com`,
        city: pick(cities),
        source: pick(sources),
        loanAmount: Math.round((50000 + r() * 2000000) / 1000) * 1000,
        notes: i % 7 === 0 ? "Interested in quick processing." : null,
        status,
        currentAssigneeId: assignee,
      };
    });

    // create in chunks
    for (let i = 0; i < leadsData.length; i += 500) {
      await prisma.lead.createMany({ data: leadsData.slice(i, i + 500) });
      console.log(`  leads ${Math.min(i + 500, leadsData.length)}/3000`);
    }

    // fetch leads for relations
    const allLeads = await prisma.lead.findMany({ select: { id: true, status: true, currentAssigneeId: true } });
    const assigned = allLeads.filter(l => l.currentAssigneeId);

    // Assignments for assigned leads
    const assignmentRows = assigned.slice(0, 2000).map(l => ({
      leadId: l.id, assignedToId: l.currentAssigneeId!, assignedById: admin.id, reason: "seed"
    }));
    for (let i = 0; i < assignmentRows.length; i += 500) {
      await prisma.leadAssignment.createMany({ data: assignmentRows.slice(i, i + 500) });
    }

    // Call logs over last 30 days + today
    console.log("Creating call logs/followups...");
    const now = new Date();
    const callRows: any[] = [];
    const followUpRows: any[] = [];
    const outcomes: CallOutcome[] = ["CONNECTED","NO_ANSWER","BUSY","SWITCHED_OFF","WRONG_NUMBER","CALLBACK"];
    for (let day = 30; day >= 0; day--) {
      const d = new Date(now);
      d.setDate(d.getDate() - day);
      // create some calls per staff per day (more for today)
      for (const s of staffUsers) {
        const count = day === 0 ? 20 + Math.floor(r() * 15) : Math.floor(r() * 18); // light but present
        for (let c = 0; c < count; c++) {
          const lead = pick(assigned.length ? assigned : allLeads);
          const outcome = pick(outcomes);
          const calledAt = new Date(d);
          calledAt.setHours(9 + Math.floor(r() * 9), Math.floor(r() * 60), Math.floor(r() * 60), 0);
          const followUpDate = outcome === "CALLBACK" || (outcome === "CONNECTED" && r() > 0.8) ? new Date(now.getTime() + (Math.floor(r() * 7) - 2) * 86400000) : null;
          callRows.push({ leadId: lead.id, userId: s.id, outcome, remarks: outcome === "CONNECTED" ? "Discussed loan options." : "No detailed discussion.", durationSec: 30 + Math.floor(r() * 300), followUpDate, calledAt });
          if (followUpDate) {
            followUpRows.push({ leadId: lead.id, userId: s.id, dueAt: followUpDate, note: "Follow up on loan discussion", status: followUpDate < new Date(now.getTime() - 86400000) && r() > 0.5 ? FollowUpStatus.DONE : FollowUpStatus.PENDING, completedAt: null });
          }
        }
      }
    }
    for (let i = 0; i < callRows.length; i += 1000) await prisma.callLog.createMany({ data: callRows.slice(i, i + 1000) });
    for (let i = 0; i < followUpRows.length; i += 1000) await prisma.followUp.createMany({ data: followUpRows.slice(i, i + 1000) });

    // Applications across stages
    console.log("Creating applications...");
    const appStatuses: ApplicationStatus[] = ["DOCUMENTS_PENDING","SUBMITTED_TO_BANK","UNDER_REVIEW","APPROVED","REJECTED","DISBURSED","CLOSED"];
    const interestedLeads = allLeads.filter(l => ["INTERESTED","CONVERTED","FOLLOW_UP","CONTACTED"].includes(l.status) && l.currentAssigneeId).slice(0, 120);
    for (let i = 0; i < interestedLeads.length; i++) {
      const lead = interestedLeads[i];
      const scheme = pick(schemes);
      const status = appStatuses[i % appStatuses.length];
      const requestedAmount = 100000 + Math.floor(r() * 900000);
      const app = await prisma.loanApplication.create({
        data: {
          leadId: lead.id, bankId: scheme.bankId, schemeId: scheme.id, assignedToId: lead.currentAssigneeId!,
          status, requestedAmount,
          approvedAmount: ["APPROVED","DISBURSED","CLOSED"].includes(status) ? requestedAmount : null,
          disbursedAmount: ["DISBURSED","CLOSED"].includes(status) ? requestedAmount : null,
          referenceNumber: `LN${20260000 + i}`,
          submittedAt: status !== "DOCUMENTS_PENDING" ? new Date(now.getTime() - (10 + i % 20) * 86400000) : null,
          approvedAt: ["APPROVED","DISBURSED","CLOSED"].includes(status) ? new Date(now.getTime() - (5 + i % 10) * 86400000) : null,
          disbursedAt: ["DISBURSED","CLOSED"].includes(status) ? new Date(now.getTime() - (2 + i % 5) * 86400000) : null,
          closedAt: status === "CLOSED" ? new Date(now.getTime() - (1 + i % 3) * 86400000) : null,
          rejectionReason: status === "REJECTED" ? "Bank policy mismatch" : null,
        },
      });
      await prisma.applicationStatusHistory.create({ data: { applicationId: app.id, fromStatus: null, toStatus: "DOCUMENTS_PENDING", changedById: lead.currentAssigneeId!, note: "Application created" } });
      if (status !== "DOCUMENTS_PENDING") {
        await prisma.applicationStatusHistory.create({ data: { applicationId: app.id, fromStatus: "DOCUMENTS_PENDING", toStatus: status, changedById: admin.id, note: "Seeded status" } });
      }
      // documents for some applications
      for (const docType of scheme.requiredDocuments.slice(0, 2)) {
        const docStatus = status === "DOCUMENTS_PENDING" ? (i % 2 === 0 ? DocumentStatus.UPLOADED : DocumentStatus.PENDING) : DocumentStatus.VERIFIED;
        await prisma.document.create({
          data: {
            leadId: lead.id, applicationId: app.id, uploadedById: lead.currentAssigneeId!, verifiedById: docStatus === "VERIFIED" ? admin.id : null,
            type: docType, fileName: `${docType.toLowerCase()}_${i + 1}.pdf`, storageKey: `seed/${app.id}/${docType.toLowerCase()}.pdf`,
            mimeType: "application/pdf", sizeBytes: 120000, status: docStatus, verifiedAt: docStatus === "VERIFIED" ? new Date() : null,
          }
        });
      }
    }

    // ensure today's followups exist
    for (let i = 0; i < 40; i++) {
      const lead = pick(assigned);
      const due = new Date();
      due.setHours(10 + (i % 8), 0, 0, 0);
      await prisma.followUp.create({ data: { leadId: lead.id, userId: lead.currentAssigneeId!, dueAt: due, note: "Today's scheduled follow-up", status: FollowUpStatus.PENDING } });
    }
  } else {
    console.log(`Leads already exist (${leadCount}), skipping bulk seed.`);
  }

  console.log("Seed complete.");
  console.log("Admin: admin@demo.com / Admin@123");
  console.log("Staff: staff1@demo.com ... staff20@demo.com / Staff@123");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
