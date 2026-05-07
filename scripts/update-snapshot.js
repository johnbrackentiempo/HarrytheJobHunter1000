const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { scanJobs } = require("../server");

const SNAPSHOT_PATH = path.join(__dirname, "..", "public", "jobs-snapshot.js");

function loadSnapshot() {
  const code = fs.readFileSync(SNAPSHOT_PATH, "utf8");
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.JOB_SNAPSHOT;
}

function saveSnapshot(snapshot) {
  const body = `window.JOB_SNAPSHOT = ${JSON.stringify(snapshot, null, 2)};\n`;
  fs.writeFileSync(SNAPSHOT_PATH, body, "utf8");
}

function slug(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
}

function haystack(job) {
  return [
    job.title,
    job.organization,
    job.location,
    job.deadline,
    job.source,
    job.description,
    ...(job.tags || [])
  ].join(" ").toLowerCase();
}

function deadlineTime(deadline) {
  if (!deadline || /rolling|open/i.test(deadline)) return Number.POSITIVE_INFINITY;
  const match = String(deadline).match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})|([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})|(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (!match) return Number.POSITIVE_INFINITY;
  let raw;
  if (match[1]) raw = `${match[1]} ${match[2]} ${match[3]}`;
  else if (match[4]) raw = `${match[5]} ${match[4]} ${match[6]}`;
  else raw = `${match[8]}/${match[7]}/${match[9].length === 2 ? `20${match[9]}` : match[9]}`;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? Number.POSITIVE_INFINITY : date.getTime();
}

function isExpired(job) {
  const time = deadlineTime(job.deadline);
  if (!Number.isFinite(time)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return time < today.getTime();
}

function isBrussels(job) {
  return /brussels|belgium|hybrid/i.test(`${job.location} ${job.description}`);
}

function scoreJohn(job) {
  const text = haystack(job);
  let score = 0;
  if (/policy|public affairs|eu affairs|advocacy|regulatory/.test(text)) score += 28;
  if (/trade|market access|export|agri|food|agriculture|cap|internal market/.test(text)) score += 25;
  if (/economist|economic|analysis|analyst|research|briefing/.test(text)) score += 22;
  if (/commission|parliament|council|institution|agency|dg /.test(text)) score += 14;
  if (/stakeholder|report|consultation|project/.test(text)) score += 10;
  if (/intern|trainee|assistant accountant|accounting/.test(text)) score -= 35;
  return Math.max(0, Math.min(96, score + 28));
}

function scoreMarco(job) {
  const text = haystack(job);
  let score = 0;
  if (/communication|communications|media|editorial|content|newsletter|press|social media|digital/.test(text)) score += 30;
  if (/project|programme|program|grant|eu-funded|horizon|life|erasmus|consortium|partner/.test(text)) score += 28;
  if (/event|webinar|meeting|stakeholder|outreach|public engagement|dissemination/.test(text)) score += 18;
  if (/website|wordpress|analytics|report|publication|campaign/.test(text)) score += 14;
  if (/internship|intern|trainee|accountant|accounting/.test(text)) score -= 32;
  if (/german-speaking|dutch-speaking/.test(text)) score -= 20;
  return Math.max(0, Math.min(96, score + 24));
}

function categoryFor(job, profileKey) {
  const text = haystack(job);
  if (profileKey === "marco" && /project|programme|program|grant|eu-funded|horizon|life|erasmus/.test(text)) return "Project Management";
  if (/communication|communications|media|editorial|content|press|social media|digital/.test(text)) return "Communications";
  if (/institution|commission|agency|parliament|council/.test(text)) return "Institutional";
  if (/trade|chamber|export|market access/.test(text)) return "Trade Office";
  return "Policy";
}

function priorityFor(score) {
  if (score >= 90) return "Apply first";
  if (score >= 82) return "Strong match";
  if (score >= 70) return "Good backup";
  return "Stretch";
}

function enrich(job, profileKey, score) {
  const marco = profileKey === "marco";
  return {
    id: `auto-${profileKey}-${slug(job.source)}-${slug(job.title)}-${slug(job.organization)}`,
    title: job.title,
    organization: job.organization || job.source,
    location: job.location || "Brussels, Belgium",
    deadline: job.deadline || "Check employer page",
    posted: job.posted || "Found by daily updater",
    source: job.source,
    sourceId: job.sourceId,
    category: categoryFor(job, profileKey),
    url: job.url,
    description: job.description || "Daily updater candidate. Confirm details on the employer page.",
    fit: marco
      ? "Daily updater match for Marco: EU-bubble communications, project coordination, editorial/content, events, partner liaison or EU project delivery signals."
      : "Daily updater match for John: Brussels EU policy, trade, economics, public affairs, institutional or stakeholder-facing analysis signals.",
    fitScore: score,
    priority: priorityFor(score),
    coverAngle: marco
      ? "Lead with Euractiv EU project communications, editorial workflow, social media/multimedia, partner liaison, events, reporting and multilingual EU affairs experience."
      : "Lead with EU policy/economics consulting, Commission/Parliament study delivery, trade/agri-food analysis, stakeholder engagement and clear analytical drafting.",
    risks: "Auto-added by the daily updater. Confirm the vacancy is still open, Brussels-based, and aligned before applying.",
    tags: [...new Set([categoryFor(job, profileKey), ...(job.tags || [])])].slice(0, 5)
  };
}

function keyFor(job) {
  return `${job.title}|${job.organization}|${job.url}`.toLowerCase();
}

function mergeProfile(profile, profileKey, liveJobs) {
  const existing = new Map((profile.jobs || []).map((job) => [keyFor(job), job]));
  const excluded = profile.excluded || [];

  for (const job of liveJobs) {
    if (!isBrussels(job) || isExpired(job)) continue;
    const score = profileKey === "marco" ? scoreMarco(job) : scoreJohn(job);
    if (score < 70) continue;
    const enriched = enrich(job, profileKey, score);
    if (!existing.has(keyFor(enriched))) existing.set(keyFor(enriched), enriched);
  }

  const active = [];
  for (const job of existing.values()) {
    if (isExpired(job)) {
      excluded.push({
        ...job,
        id: job.id.startsWith("excluded-") ? job.id : `excluded-${job.id}`,
        reason: "Moved from Active by the daily updater because the deadline appears to have passed.",
        priority: "Expired",
        tags: [...new Set([...(job.tags || []), "Expired"])]
      });
    } else {
      active.push(job);
    }
  }

  profile.jobs = active
    .sort((a, b) => (b.fitScore || 0) - (a.fitScore || 0))
    .slice(0, 80);
  profile.excluded = dedupeJobs(excluded).slice(0, 120);
}

function dedupeJobs(jobs) {
  const seen = new Set();
  return jobs.filter((job) => {
    const key = keyFor(job);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function main() {
  const snapshot = loadSnapshot();
  const scanned = await scanJobs(true);
  const now = new Date().toISOString();
  const anySourceSucceeded = (scanned.sourceStatus || []).some((source) => source.ok);

  snapshot.scannedAt = now;
  if (anySourceSucceeded) {
    snapshot.sources = scanned.sourceStatus || snapshot.sources;
  }

  mergeProfile(snapshot, "john", scanned.jobs || []);
  if (snapshot.profiles?.marco) {
    mergeProfile(snapshot.profiles.marco, "marco", scanned.jobs || []);
    snapshot.profiles.marco.scannedAt = now;
  }

  saveSnapshot(snapshot);
  console.log(`Updated snapshot at ${now}. Live candidates scanned: ${(scanned.jobs || []).length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
