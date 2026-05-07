const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 4173);
const PUBLIC_DIR = path.join(__dirname, "public");
const APPLICATION_KIT_DIR = path.join(__dirname, "application-kit");
const CACHE_TTL_MS = 1000 * 60 * 20;

let cache = {
  timestamp: 0,
  jobs: [],
  sourceStatus: []
};

const SOURCES = [
  {
    id: "eu-careers",
    label: "EU Careers",
    category: "Institutional",
    url: "https://eu-careers.europa.eu/en/job-opportunities/open-vacancies/cast?order=created&sort=desc",
    parser: parseEuCareers
  },
  {
    id: "eu-agencies",
    label: "EU Agencies Network",
    category: "Institutional",
    url: "https://agencies-network.europa.eu/euan-job-portal_en",
    parser: parseEuAgencies
  },
  {
    id: "eurobrussels",
    label: "EuroBrussels",
    category: "Policy",
    url: "https://www.eurobrussels.com/",
    parser: parseEuroBrussels
  },
  {
    id: "euractiv",
    label: "Euractiv Jobs",
    category: "Policy",
    url: "https://jobs.euractiv.com/browse-jobs/",
    parser: parseEuractiv
  },
  {
    id: "eujobs-brussels",
    label: "EU Jobs Brussels",
    category: "Policy",
    url: "https://eujobs.brussels/jobs/",
    parser: parseEuJobsBrussels
  },
  {
    id: "eujobs-co",
    label: "EUJobs.co",
    category: "Policy",
    url: "https://www.eujobs.co/",
    parser: parseGenericCareers
  },
  {
    id: "eububblejobs",
    label: "EU Bubble Jobs",
    category: "Policy",
    url: "https://eububblejobs.com/",
    parser: parseGenericCareers
  },
  {
    id: "fipra",
    label: "FIPRA Careers",
    category: "Policy",
    url: "https://fipra.com/careers/",
    parser: parseGenericCareers
  },
  {
    id: "orgalim",
    label: "Orgalim Careers",
    category: "Policy",
    url: "https://orgalim.eu/en/jobs/",
    parser: parseGenericCareers
  },
  {
    id: "mavence",
    label: "Mavence Jobs",
    category: "Policy",
    url: "https://mavence.com/jobs/",
    parser: parseGenericCareers
  },
  {
    id: "cefic",
    label: "Cefic Careers",
    category: "Policy",
    url: "https://cefic.org/mission-and-organisation/work-at-cefic/",
    parser: parseGenericCareers
  },
  {
    id: "business-europe",
    label: "BusinessEurope Vacancies",
    category: "Trade Office",
    url: "https://www.businesseurope.eu/vacancies",
    parser: parseGenericCareers
  },
  {
    id: "eurocommerce",
    label: "EuroCommerce Careers",
    category: "Trade Office",
    url: "https://www.eurocommerce.eu/about-us/careers/",
    parser: parseGenericCareers
  },
  {
    id: "amcham-eu",
    label: "AmCham EU Careers",
    category: "Trade Office",
    url: "https://www.amchameu.eu/careers",
    parser: parseGenericCareers
  },
  {
    id: "epp-group",
    label: "EPP Group Careers",
    category: "Policy",
    url: "https://www.eppgroup.eu/who-we-are/careers",
    parser: parseGenericCareers
  },
  {
    id: "renew-europe",
    label: "Renew Europe Careers",
    category: "Policy",
    url: "https://www.reneweuropegroup.eu/jobs",
    parser: parseGenericCareers
  },
  {
    id: "greens-efa",
    label: "Greens/EFA Jobs",
    category: "Policy",
    url: "https://www.greens-efa.eu/en/jobs",
    parser: parseGenericCareers
  },
  {
    id: "sd-group",
    label: "S&D Group Jobs",
    category: "Policy",
    url: "https://www.socialistsanddemocrats.eu/jobs",
    parser: parseGenericCareers
  },
  {
    id: "efta",
    label: "EFTA Vacancies",
    category: "International Institution",
    url: "https://www.efta.int/about-efta/vacancies",
    parser: parseGenericCareers
  },
  {
    id: "nato",
    label: "NATO Careers",
    category: "International Institution",
    url: "https://www.nato.int/cps/en/natohq/recruit-hq-e.htm",
    parser: parseGenericCareers
  },
  {
    id: "ireland-eu-permrep",
    label: "Ireland EU Permanent Representation Jobs",
    category: "Embassy",
    url: "https://www.ireland.ie/en/eu/brussels/about/job-opportunities/",
    parser: parseGenericCareers
  },
  {
    id: "netherlands-eu-permrep",
    label: "Netherlands EU Representation Vacancies",
    category: "Embassy",
    url: "https://www.permanentrepresentations.nl/permanent-representations/pr-eu-brussels/vacancies",
    parser: parseGenericCareers
  }
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml"
};

function decodeEntities(value = "") {
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([a-f0-9]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&ndash;/g, "-")
    .replace(/&mdash;/g, "-")
    .replace(/&euro;/g, "€")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function cleanText(value = "") {
  return decodeEntities(value)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/data:image\/[^"'\s>]+/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[A-Za-z0-9+/=]{90,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function absoluteUrl(href, baseUrl) {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return baseUrl;
  }
}

function extractAnchors(html, baseUrl) {
  const anchors = [];
  const pattern = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = pattern.exec(html))) {
    const text = cleanText(match[2]);
    if (text.length >= 4 && text.length <= 140) {
      anchors.push({ title: text, url: absoluteUrl(match[1], baseUrl), index: match.index });
    }
  }
  return anchors;
}

function contextFrom(html, index, span = 1800) {
  const start = Math.max(0, html.lastIndexOf("<", index - 450));
  return cleanText(html.slice(start, Math.min(html.length, index + span)));
}

function makeJob(source, raw) {
  const title = normalizeTitle(raw.title);
  if (!title || title.length < 4) return null;
  const description = raw.description || "";
  return {
    id: `${source.id}:${raw.url || source.url}:${title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 180),
    title,
    organization: tidy(raw.organization || inferOrganization(description) || source.label),
    location: tidy(raw.location || inferLocation(description)),
    deadline: tidy(raw.deadline || inferDeadline(description)),
    posted: tidy(raw.posted || inferPosted(description)),
    source: source.label,
    sourceId: source.id,
    category: source.category,
    url: raw.url || source.url,
    description: tidy(description).slice(0, 260),
    tags: buildTags(title, description, source.category)
  };
}

function normalizeTitle(title = "") {
  const bad = [
    "Saved! Save this Job",
    "Browse Jobs",
    "View Details",
    "Apply Now",
    "Open main menu",
    "Search",
    "Jobs"
  ];
  const cleaned = tidy(title.replace(/\|.*$/g, ""));
  if (!cleaned || bad.some((item) => cleaned.toLowerCase() === item.toLowerCase())) return "";
  return cleaned;
}

function tidy(value = "") {
  return decodeEntities(String(value))
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();
}

function inferOrganization(text = "") {
  const patterns = [
    /([A-Z][A-Za-z0-9&().,'’\- ]{2,80})\s+(?:is looking|is seeking|seeks|Apply by|Deadline)/i,
    /\b([A-Z]{2,}[A-Za-z0-9&().,'’\- ]{0,60})\s+-\s+European/i
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1];
  }
  return "";
}

function inferLocation(text = "") {
  const locations = [
    "Brussels", "Luxembourg", "Strasbourg", "Helsinki", "Prague", "Paris",
    "The Hague", "Vienna", "Frankfurt", "Bilbao", "Lisbon", "Warsaw",
    "Amsterdam", "Remote", "Hybrid"
  ];
  return locations.find((location) => new RegExp(`\\b${location}\\b`, "i").test(text)) || "";
}

function inferDeadline(text = "") {
  const patterns = [
    /(?:deadline|closing date|apply by|position closing date)[:\s]*(\d{1,2}[./-]\d{1,2}[./-]\d{2,4}(?:\s*-\s*\d{1,2}:\d{2})?)/i,
    /(?:deadline|closing date|apply by|position closing date)[:\s]*([A-Z][a-z]+ \d{1,2},? \d{4})/i,
    /(?:deadline|closing date|apply by|position closing date)[:\s]*(\d{1,2} [A-Z][a-z]+(?: \d{4})?)/i,
    /\bApply by\s+(\d{1,2}\s+[A-Z][a-z]+\s+\d{4})/i
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1];
  }
  return "";
}

function inferPosted(text = "") {
  const match = text.match(/Posted\s+((?:\d+\s+days?\s+ago)|(?:today)|(?:yesterday)|(?:on\s+[A-Z][a-z]+\s+\d{1,2},?\s+\d{4}))/i);
  return match ? match[1] : "";
}

function buildTags(title, description, category) {
  const haystack = `${title} ${description}`.toLowerCase();
  const tagMap = [
    ["Policy", /\b(policy|public affairs|advocacy|eu affairs)\b/],
    ["Institution", /\b(european commission|parliament|council|agency|eps[o]?|eu careers|echa|eda|eu-osha)\b/],
    ["Communications", /\b(communication|communications|media|editor|press|campaign)\b/],
    ["Traineeship", /\b(trainee|traineeship|intern|internship)\b/],
    ["Legal", /\b(legal|law|lawyer|appeal)\b/],
    ["Climate", /\b(climate|environment|energy|chemicals|sustainability|transport)\b/],
    ["Management", /\b(manager|director|head|lead|coordinator)\b/]
  ];
  const tags = tagMap.filter(([, pattern]) => pattern.test(haystack)).map(([label]) => label);
  if (!tags.includes(category)) tags.unshift(category);
  return [...new Set(tags)].slice(0, 4);
}

function parseEuCareers(html, source) {
  const anchors = extractAnchors(html, source.url);
  const jobs = anchors
    .filter((anchor) => /job-opportunities|vacanc|cast|selection|notice|competition/i.test(anchor.url + anchor.title))
    .map((anchor) => makeJob(source, {
      title: anchor.title,
      url: anchor.url,
      description: contextFrom(html, anchor.index)
    }))
    .filter(Boolean);
  return jobs.length ? jobs : parseRowsFromText(html, source);
}

function parseEuAgencies(html, source) {
  const anchors = extractAnchors(html, source.url);
  return anchors
    .filter((anchor) => /vacanc|job|trainee|opportunit|euan/i.test(anchor.url + anchor.title))
    .map((anchor) => makeJob(source, {
      title: anchor.title,
      url: anchor.url,
      description: contextFrom(html, anchor.index)
    }))
    .filter(Boolean);
}

function parseEuroBrussels(html, source) {
  const anchors = extractAnchors(html, source.url);
  return anchors
    .filter((anchor) => /jobs|job/i.test(anchor.url) && !/subscribe|login|saved|category/i.test(anchor.title))
    .map((anchor) => makeJob(source, {
      title: anchor.title,
      url: anchor.url,
      ...detailsFromEuroBrusselsUrl(anchor.url, anchor.title),
      description: contextFrom(html, anchor.index)
    }))
    .filter(Boolean);
}

function detailsFromEuroBrusselsUrl(url, title) {
  try {
    const slug = decodeURIComponent(new URL(url).pathname.split("/").filter(Boolean).pop() || "");
    const parts = slug.split("_").filter(Boolean);
    const titleParts = title.replace(/&/g, " ").split(/\s+/).map((part) => part.toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean);
    let cursor = 0;
    while (cursor < parts.length && titleParts.includes(parts[cursor].toLowerCase().replace(/[^a-z0-9]/g, ""))) cursor += 1;
    const locationIndex = parts.findIndex((part, index) => index > cursor && /^(brussels|luxembourg|paris|vienna|prague|helsinki|amsterdam|geneva|london|the|hague)$/i.test(part));
    const orgEnd = locationIndex > cursor ? locationIndex : Math.min(parts.length, cursor + 5);
    return {
      organization: parts.slice(cursor, orgEnd).join(" "),
      location: locationIndex >= 0 ? parts.slice(locationIndex, Math.min(parts.length, locationIndex + 2)).join(" ").replace(/\bBelgium\b/i, "").trim() : ""
    };
  } catch {
    return {};
  }
}

function parseEuractiv(html, source) {
  const anchors = extractAnchors(html, source.url);
  return anchors
    .filter((anchor) => /job|position|officer|policy|director|manager|advisor|assistant|intern/i.test(anchor.title + anchor.url))
    .map((anchor) => makeJob(source, {
      title: anchor.title,
      url: anchor.url,
      description: contextFrom(html, anchor.index)
    }))
    .filter(Boolean);
}

function parseEuJobsBrussels(html, source) {
  const text = cleanText(html);
  const jobs = [];
  const pattern = /([^.!?]{8,110}?)\s+([A-Z][A-Za-z0-9&().,'’#\- ]{2,75})\s+(?:Apply by\s+(\d{1,2}\s+[A-Z][a-z]+\s+\d{4})|Rolling basis)/g;
  let match;
  while ((match = pattern.exec(text))) {
    jobs.push(makeJob(source, {
      title: match[1],
      organization: match[2],
      deadline: match[3] || "Rolling basis",
      url: source.url,
      description: match[0]
    }));
  }
  return jobs.filter(Boolean);
}

function parseGenericCareers(html, source) {
  const anchors = extractAnchors(html, source.url);
  const jobs = anchors
    .filter((anchor) => {
      const context = contextFrom(html, anchor.index, 1200);
      const combined = `${anchor.title} ${anchor.url} ${context}`;
      return /job|jobs|career|careers|vacanc|opportunit|position|officer|manager|adviser|advisor|consultant|assistant|coordinator|intern|trainee|apply|deadline/i.test(combined)
        && !/privacy|cookie|linkedin|facebook|twitter|instagram|newsletter|contact|about us|our team/i.test(anchor.title);
    })
    .map((anchor) => makeJob(source, {
      title: anchor.title,
      url: anchor.url,
      description: contextFrom(html, anchor.index)
    }))
    .filter(Boolean);

  if (jobs.length) return jobs;
  return parseCardsFromText(html, source);
}

function parseCardsFromText(html, source) {
  const text = cleanText(html);
  const jobs = [];
  const chunks = text.split(/(?=Deadline|Application deadline|Apply by|Position closing date|JOB OFFER|Vacancy)/i).slice(0, 40);
  for (const chunk of chunks) {
    if (!/deadline|apply|vacancy|job offer|position closing date/i.test(chunk)) continue;
    const titleMatch = chunk.match(/(?:JOB OFFER|Vacancy|Position)?\s*([A-Z][A-Za-z0-9&(),.'\-\/ ]{5,90})/);
    if (!titleMatch) continue;
    jobs.push(makeJob(source, {
      title: titleMatch[1],
      url: source.url,
      description: chunk.slice(0, 700)
    }));
  }
  return jobs.filter(Boolean);
}

function parseRowsFromText(html, source) {
  const text = cleanText(html);
  const jobs = [];
  const rowPattern = /([A-Z][^|]{5,110})\s+\|\s+([^|]{0,80})\s+\|\s+([^|]{0,30})\s+\|\s+([^|]{2,80})\s+\|\s+([^|]{2,80})\s+\|\s+(\d{2}\/\d{2}\/\d{4})\s+\|\s+(\d{2}\/\d{2}\/\d{4}(?:\s+-\s+\d{2}:\d{2})?)/g;
  let match;
  while ((match = rowPattern.exec(text))) {
    jobs.push(makeJob(source, {
      title: match[1],
      organization: match[4],
      location: match[5],
      deadline: match[7],
      description: match[0],
      url: source.url
    }));
  }
  return jobs.filter(Boolean);
}

function uniqueJobs(jobs) {
  const seen = new Set();
  return jobs.filter((job) => {
    const key = `${job.title}|${job.organization}|${job.source}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function scoreJob(job) {
  let score = 0;
  if (job.posted) score += 20;
  if (/today|yesterday|1 day/i.test(job.posted)) score += 30;
  if (job.deadline) score += 10;
  if (job.category === "Institutional") score += 6;
  if (/policy|public affairs|eu affairs/i.test(`${job.title} ${job.description}`)) score += 8;
  return score;
}

async function scanJobs(force = false) {
  if (!force && Date.now() - cache.timestamp < CACHE_TTL_MS && cache.jobs.length) return cache;

  const results = await Promise.allSettled(SOURCES.map(async (source) => {
    const response = await fetch(source.url, {
      headers: {
        "user-agent": "EU Jobs Scanner/1.0 (+local research tool)",
        "accept": "text/html,application/xhtml+xml"
      }
    });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const html = await response.text();
    const jobs = uniqueJobs(source.parser(html, source)).slice(0, 35);
    return { source, jobs };
  }));

  const sourceStatus = [];
  const jobs = [];
  for (const result of results) {
    if (result.status === "fulfilled") {
      jobs.push(...result.value.jobs);
      sourceStatus.push({
        id: result.value.source.id,
        label: result.value.source.label,
        url: result.value.source.url,
        ok: true,
        count: result.value.jobs.length
      });
    } else {
      const source = SOURCES[sourceStatus.length];
      sourceStatus.push({
        id: source.id,
        label: source.label,
        url: source.url,
        ok: false,
        count: 0,
        error: result.reason.message
      });
    }
  }

  cache = {
    timestamp: Date.now(),
    jobs: uniqueJobs(jobs).sort((a, b) => scoreJob(b) - scoreJob(a)),
    sourceStatus
  };
  return cache;
}

function sendJson(res, payload, status = 200) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  res.end(body);
}

function serveStatic(req, res) {
  const rawPath = decodeURIComponent(new URL(req.url, `http://localhost:${PORT}`).pathname);
  const route = staticRoute(rawPath);
  if (!route) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  const filePath = route.filePath;
  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "content-type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream" });
    res.end(data);
  });
}

function staticRoute(rawPath) {
  if (rawPath === "/" || rawPath === "/index.html") {
    return { filePath: path.join(PUBLIC_DIR, "index.html") };
  }

  if (rawPath.startsWith("/application-kit/")) {
    const relativePath = rawPath.replace(/^\/application-kit\//, "");
    const filePath = path.normalize(path.join(APPLICATION_KIT_DIR, relativePath));
    if (!filePath.startsWith(APPLICATION_KIT_DIR)) return null;
    return { filePath };
  }

  const safePath = rawPath.startsWith("/public/") ? rawPath.replace(/^\/public/, "") : rawPath;
  const filePath = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!filePath.startsWith(PUBLIC_DIR)) return null;
  return { filePath };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname === "/api/jobs") {
    try {
      const data = await scanJobs(url.searchParams.get("refresh") === "true");
      sendJson(res, {
        scannedAt: new Date(data.timestamp).toISOString(),
        jobs: data.jobs,
        sources: data.sourceStatus
      });
    } catch (error) {
      sendJson(res, { error: error.message, jobs: [], sources: [] }, 500);
    }
    return;
  }
  serveStatic(req, res);
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`EU Jobs Scanner running at http://localhost:${PORT}`);
  });
}

module.exports = { scanJobs, server };
