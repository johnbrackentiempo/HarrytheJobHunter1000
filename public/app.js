const STORAGE_KEY = "euJobsDashboard:v2";
const EMAIL_STORAGE_KEY = "euJobsDashboard:alertEmail";
const TASK_STORAGE_KEY = "euJobsDashboard:weeklyTasks";
const PROFILE_STORAGE_KEY = "euJobsDashboard:activeProfile";

const state = {
  snapshot: null,
  activeProfile: loadActiveProfile(),
  jobs: [],
  excluded: [],
  sources: [],
  hiddenMarkets: [],
  hiddenMarketJobs: [],
  careerPlan: {},
  profile: {},
  type: "All",
  source: "All",
  search: "",
  view: "active",
  sort: "priority",
  scannedAt: null,
  decisions: loadDecisions(),
  taskChecks: loadTaskChecks()
};

const elements = {
  refreshButton: document.querySelector("#refreshButton"),
  profileSelect: document.querySelector("#profileSelect"),
  searchInput: document.querySelector("#searchInput"),
  sourceSelect: document.querySelector("#sourceSelect"),
  sortSelect: document.querySelector("#sortSelect"),
  sourceList: document.querySelector("#sourceList"),
  hiddenMarketList: document.querySelector("#hiddenMarketList"),
  nextActions: document.querySelector("#nextActions"),
  targetLanes: document.querySelector("#targetLanes"),
  weeklyPlan: document.querySelector("#weeklyPlan"),
  sourceMap: document.querySelector("#sourceMap"),
  outreachList: document.querySelector("#outreachList"),
  roleSignals: document.querySelector("#roleSignals"),
  jobsList: document.querySelector("#jobsList"),
  emailInput: document.querySelector("#emailInput"),
  emailDraftButton: document.querySelector("#emailDraftButton"),
  emailStatus: document.querySelector("#emailStatus"),
  statusMessage: document.querySelector("#statusMessage"),
  jobCount: document.querySelector("#jobCount"),
  jobCountLabel: document.querySelector("#jobCountLabel"),
  priorityCount: document.querySelector("#priorityCount"),
  updatedAt: document.querySelector("#updatedAt"),
  profileSummary: document.querySelector("#profileSummary"),
  segments: [...document.querySelectorAll(".segment")],
  viewTabs: [...document.querySelectorAll(".view-tab")],
  toolboxTabs: [...document.querySelectorAll(".toolbox-tab")],
  toolboxPanels: [...document.querySelectorAll(".toolbox-panel")],
  viewCounts: Object.fromEntries([...document.querySelectorAll("[data-count]")].map((node) => [node.dataset.count, node]))
};

function loadDecisions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveDecisions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.decisions));
}

function loadTaskChecks() {
  try {
    return JSON.parse(localStorage.getItem(TASK_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveTaskChecks() {
  localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(state.taskChecks));
}

function loadActiveProfile() {
  return localStorage.getItem(PROFILE_STORAGE_KEY) || "john";
}

function saveActiveProfile(value) {
  localStorage.setItem(PROFILE_STORAGE_KEY, value);
}

function loadEmailAddress() {
  return localStorage.getItem(EMAIL_STORAGE_KEY) || "";
}

function saveEmailAddress(value) {
  localStorage.setItem(EMAIL_STORAGE_KEY, value.trim());
}

function text(value) {
  return value || "Not listed";
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatRefreshTime(iso) {
  if (!iso) return "Waiting";
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "short"
  }).format(new Date(iso));
}

function decisionFor(job) {
  return state.decisions[job.id] || "active";
}

function priorityFor(job) {
  if (job.priority) return job.priority;
  if ((job.fitScore || 0) >= 90) return "Apply first";
  if ((job.fitScore || 0) >= 82) return "Strong match";
  if ((job.fitScore || 0) >= 75) return "Good backup";
  return "Stretch";
}

function coverAngleFor(job) {
  if (job.coverAngle) return job.coverAngle;
  const haystack = `${job.title} ${(job.tags || []).join(" ")} ${job.description}`.toLowerCase();
  if (/economist|economic/.test(haystack)) {
    return "Lead with the S&P economist role, the 30+ EU market-entry handbooks, and your ability to turn economic evidence into Commission-ready policy outputs.";
  }
  if (/agri|food|cap|agriculture/.test(haystack)) {
    return "Lead with DG AGRI work, agri-food trade handbooks, CAP evaluation exposure, and third-country market analysis.";
  }
  if (/embassy|permanent representation|mission/.test(haystack)) {
    return "Lead with Brussels EU policy fluency, economic and trade analysis, stakeholder reporting, and your ability to brief institutional or diplomatic audiences clearly.";
  }
  if (/trade office|export|investment|international trade|trade policy/.test(haystack)) {
    return "Put the trade story first: 30+ market-entry handbooks, third-country market analysis, DG AGRI work, and policy-facing reports for stakeholders.";
  }
  if (/international institution|nato|efta|eed|endowment|intergovernmental/.test(haystack)) {
    return "Frame yourself as an institutional operator: EU study delivery, multilingual Brussels context, stakeholder coordination, and policy analysis under formal procedures.";
  }
  if (/commission|institutional|european commission/.test(haystack)) {
    return "Frame yourself as already fluent in EU institutional delivery: Commission/Parliament studies, deadlines, stakeholder engagement, and clear analytical drafting.";
  }
  if (/public affairs|eu affairs|policy/.test(haystack)) {
    return "Position yourself as a policy consultant who combines technical analysis, EU process literacy, and private-sector stakeholder advice.";
  }
  if (/communications|communication|media|press|social media|public engagement/.test(haystack)) {
    return "Bridge policy and communications: PRE social media/events experience, stakeholder-facing EU study work, and the ability to turn technical policy into clear messages.";
  }
  if (/climate|energy|transport|chemicals/.test(haystack)) {
    return "Use the regulatory-analysis thread: EU policy monitoring, agricultural inputs, fertiliser/natural gas market work, and evidence-based stakeholder insights.";
  }
  return "Emphasize EU policy analysis, economics, stakeholder engagement, and delivery of complex institutional research under deadline.";
}

function risksFor(job) {
  if (job.risks) return job.risks;
  const haystack = `${job.title} ${(job.tags || []).join(" ")} ${job.description}`.toLowerCase();
  if (/head|director|senior lead/.test(haystack)) return "Check seniority and people-management expectations; show project-phase leadership and junior analyst support clearly.";
  if (/communications|communication|media|press|social media/.test(haystack)) return "Pure communications roles may expect media contacts, portfolio examples, or campaign ownership; use PRE experience and policy-to-message examples to close the gap.";
  if (/embassy/.test(haystack)) return "Embassy roles may require Dutch or French, security/background checks, and strong representational judgement; confirm language threshold early.";
  if (/trade office|export|investment/.test(haystack)) return "Check whether the role is policy analysis or business-development delivery; tailor toward trade evidence, market access, and stakeholder reports.";
  if (/nato|efta|international institution|eed|endowment/.test(haystack)) return "Confirm nationality, language, clearance, and contract restrictions. Some international organisations have narrow eligibility rules.";
  if (/chemicals|reach/.test(haystack)) return "Sector is adjacent rather than core; bridge through regulatory analysis, sustainability, inputs, and stakeholder processes.";
  if (/climate|energy|transport/.test(haystack)) return "Climate/energy is relevant but not the main CV spine; anchor the application in market assessment and EU regulatory analysis.";
  if (/employment|empl/.test(haystack)) return "Employment policy is less central than trade/agri-food, so lean on economics, institutional delivery, and cross-policy adaptability.";
  return "Check exact years of experience, language requirements, and whether the role expects direct advocacy ownership.";
}

function priorityRank(job) {
  return {
    "Apply first": 1,
    "Strong match": 2,
    "Good backup": 3,
    "Stretch": 4
  }[priorityFor(job)] || 5;
}

function deadlineDate(job) {
  if (/rolling|open/i.test(job.deadline || "")) return new Date("2099-12-31").getTime();
  const match = String(job.deadline || "").match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})|([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (!match) return new Date("2099-12-31").getTime();
  const raw = match[1] ? `${match[1]} ${match[2]} ${match[3]}` : `${match[5]} ${match[4]} ${match[6]}`;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? new Date("2099-12-31").getTime() : date.getTime();
}

function scanBaseDate() {
  const date = state.scannedAt ? new Date(state.scannedAt) : new Date();
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function postedDate(job) {
  const posted = String(job.posted || "").toLowerCase();
  const base = scanBaseDate();
  const day = 24 * 60 * 60 * 1000;
  if (!posted) return 0;
  if (/today|just posted/.test(posted)) return base.getTime();
  if (/yesterday/.test(posted)) return base.getTime() - day;

  const daysAgo = posted.match(/(\d+)\s+days?\s+ago/);
  if (daysAgo) return base.getTime() - Number(daysAgo[1]) * day;

  const weeksAgo = posted.match(/(\d+)\s+weeks?\s+ago/);
  if (weeksAgo) return base.getTime() - Number(weeksAgo[1]) * 7 * day;
  if (/last week/.test(posted)) return base.getTime() - 7 * day;

  const explicitDate = posted.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})|([a-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (!explicitDate) return 0;
  const raw = explicitDate[1]
    ? `${explicitDate[1]} ${explicitDate[2]} ${explicitDate[3]}`
    : `${explicitDate[5]} ${explicitDate[4]} ${explicitDate[6]}`;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function isLatestJob(job) {
  const posted = postedDate(job);
  if (!posted) return false;
  const newestWindow = 14 * 24 * 60 * 60 * 1000;
  return scanBaseDate().getTime() - posted <= newestWindow;
}

function matchesSearch(job) {
  if (!state.search) return true;
  const haystack = [
    job.title,
    job.organization,
    job.location,
    job.deadline,
    job.source,
    job.description,
    job.fit,
    job.coverAngle,
    ...(job.tags || [])
  ].join(" ").toLowerCase();
  return state.search.toLowerCase().split(/\s+/).every((term) => haystack.includes(term));
}

function sortedJobs(jobs) {
  return [...jobs].sort((a, b) => {
    if (state.type === "Latest") return postedDate(b) - postedDate(a) || priorityRank(a) - priorityRank(b) || (b.fitScore || 0) - (a.fitScore || 0);
    if (state.sort === "deadline") return deadlineDate(a) - deadlineDate(b) || (b.fitScore || 0) - (a.fitScore || 0);
    if (state.sort === "fit") return (b.fitScore || 0) - (a.fitScore || 0) || deadlineDate(a) - deadlineDate(b);
    if (state.sort === "source") return a.source.localeCompare(b.source) || priorityRank(a) - priorityRank(b);
    return priorityRank(a) - priorityRank(b) || (b.fitScore || 0) - (a.fitScore || 0) || deadlineDate(a) - deadlineDate(b);
  });
}

function topActiveJobs(limit = 4) {
  return sortedJobs(state.jobs.filter((job) => decisionFor(job) === "active")).slice(0, limit);
}

function hiddenMarketJobs() {
  return state.hiddenMarketJobs || [];
}

function alertJobs() {
  const active = state.jobs.filter((job) => decisionFor(job) === "active");
  const saved = state.jobs.filter((job) => decisionFor(job) === "saved");
  return sortedJobs([...saved, ...active]).slice(0, 7);
}

function createEmailBody(jobs) {
  const lines = [
    "CV-matched EU jobs alert",
    "",
    `Snapshot: ${formatRefreshTime(state.scannedAt)}`,
    `Profile: ${state.profile.summary || "Brussels EU policy/economics profile"}`,
    "",
    "Top matches:"
  ];

  jobs.forEach((job, index) => {
    lines.push("");
    lines.push(`${index + 1}. ${job.title} - ${job.organization}`);
    lines.push(`Priority: ${priorityFor(job)} | CV fit: ${job.fitScore || "n/a"}%`);
    lines.push(`Location: ${job.location} | Deadline: ${job.deadline || "Not listed"}`);
    lines.push(`Why: ${job.fit || "Relevant EU policy role."}`);
    lines.push(`Application angle: ${coverAngleFor(job)}`);
    lines.push(`Link: ${job.url}`);
  });

  lines.push("");
  lines.push("Generated from the local EU Jobs Dashboard. Please review links and deadlines before applying.");
  return lines.join("\n");
}

function createEmailDraft() {
  const email = elements.emailInput.value.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    elements.emailStatus.textContent = "Add a valid email address first.";
    return;
  }

  const jobs = alertJobs();
  if (!jobs.length) {
    elements.emailStatus.textContent = "No active or saved jobs to include in the alert.";
    return;
  }

  saveEmailAddress(email);
  const subject = `EU jobs alert: ${jobs.length} Brussels matches`;
  const body = createEmailBody(jobs);
  const mailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = mailto;
  elements.emailStatus.textContent = `Draft created with ${jobs.length} roles. Review it before sending.`;
}

async function copyText(value) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(value);
    return true;
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  return copied;
}

function visibleJobs() {
  if (state.type === "Latest") {
    return sortedJobs(state.jobs.filter((job) => {
      const sourceOk = state.source === "All" || job.sourceId === state.source;
      const decisionOk = decisionFor(job) === state.view;
      return sourceOk && decisionOk && isLatestJob(job) && matchesSearch(job);
    }));
  }
  if (state.type === "Hidden Market") return sortedJobs(hiddenMarketJobs().filter(matchesSearch));
  if (state.view === "excluded") return sortedJobs(state.excluded.filter(matchesSearch));

  return sortedJobs(state.jobs.filter((job) => {
    const typeOk = state.type === "All" || job.category === state.type;
    const sourceOk = state.source === "All" || job.sourceId === state.source;
    const decisionOk = decisionFor(job) === state.view;
    return typeOk && sourceOk && decisionOk && matchesSearch(job);
  }));
}

function renderSources() {
  elements.sourceSelect.innerHTML = [
    '<option value="All">All sources</option>',
    ...state.sources.map((source) => `<option value="${escapeHtml(source.id)}">${escapeHtml(source.label)}</option>`)
  ].join("");
  elements.sourceSelect.value = state.source;
  elements.profileSummary.textContent = state.profile.summary || "EU policy, economics, agri-food trade, institutional studies, stakeholder engagement.";

  elements.sourceList.innerHTML = state.sources.map((source) => `
    <article class="source-item">
      <div class="source-row">
        <span class="source-name">${escapeHtml(source.label)}</span>
        <span class="source-state ${source.ok ? "" : "error"}">${source.ok ? `${source.count} matched` : "Needs visit"}</span>
      </div>
      <a class="source-link" href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.url)}</a>
    </article>
  `).join("");
}

function renderHiddenMarkets() {
  if (!elements.hiddenMarketList) return;
  if (!state.hiddenMarkets.length) {
    elements.hiddenMarketList.innerHTML = '<p class="muted-note">No hidden-market sources loaded yet.</p>';
    return;
  }

  elements.hiddenMarketList.innerHTML = state.hiddenMarkets.map((group) => `
    <section class="hidden-market-group">
      <h3>${escapeHtml(group.category)}</h3>
      <div class="hidden-market-links">
        ${(group.items || []).map((item) => `
          <a class="hidden-market-link" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">
            <span>${escapeHtml(item.label)}</span>
            <small>${escapeHtml(item.note)}</small>
          </a>
        `).join("")}
      </div>
    </section>
  `).join("");
}

function renderCareerPlan() {
  renderNextActions();
  renderTargetLanes();
  renderWeeklyPlan();
  renderSourceMap();
  renderOutreachKit();
  renderRoleSignals();
}

function renderNextActions() {
  if (!elements.nextActions) return;
  const topJobs = topActiveJobs(4);
  if (!topJobs.length) {
    elements.nextActions.innerHTML = '<p class="muted-note">No active roles are waiting. Check Saved or Hidden Market.</p>';
    return;
  }

  elements.nextActions.innerHTML = topJobs.map((job, index) => `
    <article class="next-action">
      <span>${index + 1}</span>
      <div>
        <a href="${escapeHtml(job.url)}" target="_blank" rel="noreferrer">${escapeHtml(job.title)}</a>
        <p>${escapeHtml(job.organization)} | ${escapeHtml(job.deadline || "Deadline not listed")} | ${escapeHtml(priorityFor(job))}</p>
      </div>
    </article>
  `).join("");
}

function renderTargetLanes() {
  if (!elements.targetLanes) return;
  const lanes = state.careerPlan.targetLanes || [];
  elements.targetLanes.innerHTML = lanes.map((lane) => `
    <article class="target-lane">
      <div class="lane-topline">
        <strong>${escapeHtml(lane.name)}</strong>
        <span>${escapeHtml(lane.fit)}</span>
      </div>
      <p>${escapeHtml(lane.pitch)}</p>
      <div class="lane-tags">
        ${(lane.searchTerms || []).map((term) => `<span>${escapeHtml(term)}</span>`).join("")}
      </div>
    </article>
  `).join("");
}

function renderWeeklyPlan() {
  if (!elements.weeklyPlan) return;
  const tasks = state.careerPlan.weeklyPlan || [];
  elements.weeklyPlan.innerHTML = tasks.map((task) => `
    <label class="weekly-task">
      <input type="checkbox" data-task-id="${escapeHtml(task.id)}" ${state.taskChecks[task.id] ? "checked" : ""}>
      <span>
        <strong>${escapeHtml(task.label)}</strong>
        <small>${escapeHtml(task.detail)}</small>
      </span>
    </label>
  `).join("");
}

function renderSourceMap() {
  if (!elements.sourceMap) return;
  const sources = state.careerPlan.sourceMap || [];
  if (!sources.length) {
    elements.sourceMap.innerHTML = '<p class="muted-note">No source intelligence loaded yet.</p>';
    return;
  }

  elements.sourceMap.innerHTML = sources.map((source) => `
    <article class="source-map-card">
      <div class="source-map-topline">
        <div>
          <strong>${escapeHtml(source.name)}</strong>
          <span>${escapeHtml(source.type)}</span>
        </div>
        <b>${escapeHtml(source.score)}</b>
      </div>
      <p>${escapeHtml(source.why)}</p>
      <div class="source-map-meta">
        <span>${escapeHtml(source.action)}</span>
        <span>${escapeHtml(source.frequency)}</span>
      </div>
      <div class="lane-tags">
        ${(source.keywords || []).map((term) => `<span>${escapeHtml(term)}</span>`).join("")}
      </div>
      <a class="source-map-link" href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">Open source</a>
    </article>
  `).join("");
}

function renderOutreachKit() {
  if (!elements.outreachList) return;
  const items = state.careerPlan.outreach || [];
  elements.outreachList.innerHTML = items.map((item) => `
    <article class="outreach-card">
      <strong>${escapeHtml(item.label)}</strong>
      <p>${escapeHtml(item.text)}</p>
      <button class="mini-button" type="button" data-copy-text="${escapeHtml(item.text)}">Copy text</button>
    </article>
  `).join("");
}

function renderRoleSignals() {
  if (!elements.roleSignals) return;
  const signals = state.careerPlan.roleSignals || [];
  elements.roleSignals.innerHTML = signals.map((signal) => `
    <article class="signal-card">
      <strong>${escapeHtml(signal.label)}</strong>
      <p>${escapeHtml(signal.detail)}</p>
    </article>
  `).join("");
}

function updateViewCounts() {
  const counts = {
    active: state.jobs.filter((job) => decisionFor(job) === "active").length,
    saved: state.jobs.filter((job) => decisionFor(job) === "saved").length,
    applied: state.jobs.filter((job) => decisionFor(job) === "applied").length,
    dismissed: state.jobs.filter((job) => decisionFor(job) === "dismissed").length,
    excluded: state.excluded.length
  };

  Object.entries(counts).forEach(([key, value]) => {
    if (elements.viewCounts[key]) elements.viewCounts[key].textContent = value;
  });
}

function actionButton(job, target, label, extraClass = "") {
  const active = decisionFor(job) === target;
  return `<button class="action-button ${extraClass} ${active ? "active" : ""}" data-action="${target}" data-id="${escapeHtml(job.id)}" type="button">${label}</button>`;
}

function renderJobs() {
  const jobs = visibleJobs();
  const activeJobs = state.jobs.filter((job) => decisionFor(job) === "active");
  updateViewCounts();
  elements.jobCount.textContent = jobs.length;
  elements.jobCountLabel.textContent = state.type === "Latest" ? "latest roles" : state.type === "Hidden Market" ? "hidden-market leads" : state.view === "excluded" ? "excluded roles" : `${state.view} roles`;
  elements.priorityCount.textContent = activeJobs.filter((job) => priorityFor(job) === "Apply first").length;
  elements.updatedAt.textContent = formatRefreshTime(state.scannedAt);

  if (!jobs.length) {
    elements.jobsList.innerHTML = `
      <div class="empty-state">
        <strong>No jobs in this view</strong>
        <p>Try another tab, broader search, or reset a dismissed role.</p>
      </div>
    `;
    return;
  }

  elements.jobsList.innerHTML = jobs.map((job) => {
    const excluded = state.view === "excluded";
    const hiddenLead = job.category === "Hidden Market";
    return `
      <article class="job-card priority-${escapeHtml(priorityFor(job).toLowerCase().replace(/\s+/g, "-"))}">
        <div class="job-head">
          <div class="job-title-row">
            <h2 class="job-title"><a href="${escapeHtml(job.url)}" target="_blank" rel="noreferrer">${escapeHtml(job.title)}</a></h2>
            <div class="badges">
              ${isLatestJob(job) ? '<span class="badge latest">Latest</span>' : ""}
              ${job.fitScore ? `<span class="badge fit">${job.fitScore}% CV fit</span>` : ""}
              <span class="badge priority">${escapeHtml(priorityFor(job))}</span>
              <span class="badge ${job.category === "Policy" ? "policy" : ""}">${escapeHtml(job.category)}</span>
            </div>
          </div>
          <div class="job-meta">
            <span class="meta-pill">${escapeHtml(text(job.organization))}</span>
            <span class="meta-pill">${escapeHtml(text(job.location))}</span>
            <span class="meta-pill">Deadline: ${escapeHtml(text(job.deadline))}</span>
            ${job.posted ? `<span class="meta-pill">Posted: ${escapeHtml(job.posted)}</span>` : ""}
            <span class="meta-pill">${escapeHtml(job.source)}</span>
          </div>
        </div>
        ${job.description ? `<p class="description">${escapeHtml(job.description)}</p>` : ""}
        ${job.fit ? `<p class="fit-note">${escapeHtml(job.fit)}</p>` : ""}
        ${excluded || hiddenLead ? "" : `
          <div class="job-detail-grid">
            <div class="application-panel"><strong>Application angle</strong><p>${escapeHtml(coverAngleFor(job))}</p></div>
            <div class="risk-panel"><strong>Watch-outs</strong><p>${escapeHtml(risksFor(job))}</p></div>
          </div>
        `}
        ${hiddenLead ? `
          <div class="job-detail-grid">
            <div class="application-panel"><strong>How to use this source</strong><p>${escapeHtml(coverAngleFor(job))}</p></div>
            <div class="risk-panel"><strong>Verification needed</strong><p>${escapeHtml(risksFor(job))}</p></div>
          </div>
        ` : ""}
        ${job.reason ? `<div class="risk-panel"><strong>Why excluded</strong><p>${escapeHtml(job.reason)}</p></div>` : ""}
        <div class="job-tags">
          ${(job.tags || []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
        </div>
        ${excluded ? "" : `
          <div class="job-actions">
            ${actionButton(job, "saved", "Save", "primary-action")}
            ${actionButton(job, "applied", "Applied")}
            ${actionButton(job, "dismissed", "Dismiss")}
            ${decisionFor(job) !== "active" ? actionButton(job, "active", "Move active") : ""}
          </div>
        `}
      </article>
    `;
  }).join("");
}

function render() {
  renderSources();
  renderHiddenMarkets();
  renderCareerPlan();
  renderJobs();
}

function applyProfileData() {
  const snapshot = state.snapshot || {};
  const profileData = snapshot.profiles?.[state.activeProfile] || snapshot;
  state.jobs = profileData.jobs || [];
  state.excluded = profileData.excluded || [];
  state.sources = profileData.sources || snapshot.sources || [];
  state.hiddenMarkets = profileData.hiddenMarkets || snapshot.hiddenMarkets || [];
  state.hiddenMarketJobs = profileData.hiddenMarketJobs || [];
  state.careerPlan = profileData.careerPlan || snapshot.careerPlan || {};
  state.profile = profileData.profile || snapshot.profile || {};
  state.scannedAt = profileData.scannedAt || snapshot.scannedAt;
}

async function scan(refresh = false) {
  elements.refreshButton.disabled = true;
  elements.refreshButton.classList.add("is-loading");
  elements.statusMessage.textContent = refresh ? "Refreshing live sources..." : "Loading CV-matched shortlist...";

  try {
    if (window.JOB_SNAPSHOT) {
      if (!window.JOB_SNAPSHOT) throw new Error("No embedded job snapshot was found.");
      state.snapshot = window.JOB_SNAPSHOT;
      applyProfileData();
      elements.statusMessage.textContent = `${state.jobs.length} Brussels roles are verified open and matched to the CV. ${state.excluded.length} expired, non-Brussels, junior, weak-fit or monitor-only roles are listed under Excluded.`;
      render();
      return;
    }

    const response = await fetch(`/api/jobs${refresh ? "?refresh=true" : ""}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "The scan did not complete.");

    state.jobs = payload.jobs || [];
    state.excluded = [];
    state.sources = payload.sources || [];
    state.profile = {};
    state.scannedAt = payload.scannedAt;
    elements.statusMessage.textContent = `${state.jobs.length} roles loaded from EU institutional and policy sources.`;
    render();
  } catch (error) {
    elements.statusMessage.textContent = `Could not scan live sources: ${error.message}`;
    elements.jobsList.innerHTML = `
      <div class="empty-state">
        <strong>Live scan unavailable</strong>
        <p>Open the embedded file version or try again in a moment.</p>
      </div>
    `;
  } finally {
    elements.refreshButton.disabled = false;
    elements.refreshButton.classList.remove("is-loading");
  }
}

elements.refreshButton.addEventListener("click", () => scan(true));
elements.searchInput.addEventListener("input", (event) => {
  state.search = event.target.value.trim();
  renderJobs();
});
elements.sourceSelect.addEventListener("change", (event) => {
  state.source = event.target.value;
  renderJobs();
});
elements.sortSelect.addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderJobs();
});
elements.emailInput.value = loadEmailAddress();
if (elements.profileSelect) {
  elements.profileSelect.value = state.activeProfile;
  elements.profileSelect.addEventListener("change", (event) => {
    state.activeProfile = event.target.value;
    saveActiveProfile(state.activeProfile);
    state.type = "All";
    state.source = "All";
    state.view = "active";
    state.search = "";
    elements.searchInput.value = "";
    elements.segments.forEach((segment) => segment.classList.toggle("active", segment.dataset.type === "All"));
    elements.viewTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.view === "active"));
    applyProfileData();
    render();
    elements.statusMessage.textContent = `${state.jobs.length} Brussels roles are verified open and matched to ${state.activeProfile === "marco" ? "Marco" : "John"} mode.`;
  });
}
elements.emailInput.addEventListener("change", (event) => saveEmailAddress(event.target.value));
elements.emailDraftButton.addEventListener("click", createEmailDraft);
if (elements.weeklyPlan) {
  elements.weeklyPlan.addEventListener("change", (event) => {
    const checkbox = event.target.closest("[data-task-id]");
    if (!checkbox) return;
    state.taskChecks[checkbox.dataset.taskId] = checkbox.checked;
    saveTaskChecks();
  });
}
if (elements.outreachList) {
  elements.outreachList.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy-text]");
    if (!button) return;
    const copied = await copyText(button.dataset.copyText);
    button.textContent = copied ? "Copied" : "Select text";
    setTimeout(() => {
      button.textContent = "Copy text";
    }, 1200);
  });
}
elements.segments.forEach((button) => {
  button.addEventListener("click", () => {
    state.type = button.dataset.type;
    elements.segments.forEach((segment) => segment.classList.toggle("active", segment === button));
    renderJobs();
  });
});
elements.viewTabs.forEach((button) => {
  button.addEventListener("click", () => {
    state.view = button.dataset.view;
    elements.viewTabs.forEach((tab) => tab.classList.toggle("active", tab === button));
    renderJobs();
  });
});
elements.toolboxTabs.forEach((button) => {
  button.addEventListener("click", () => {
    elements.toolboxTabs.forEach((tab) => tab.classList.toggle("active", tab === button));
    elements.toolboxPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.toolboxPanel === button.dataset.toolbox);
    });
  });
});
elements.jobsList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action][data-id]");
  if (!button) return;
  state.decisions[button.dataset.id] = button.dataset.action;
  if (button.dataset.action === "active") delete state.decisions[button.dataset.id];
  saveDecisions();
  renderCareerPlan();
  renderJobs();
});

scan(false);
