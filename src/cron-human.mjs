// Translate common 5-field cron expressions into concise human-readable Chinese labels.

const DOW_NAMES = {
  0: "周日",
  1: "周一",
  2: "周二",
  3: "周三",
  4: "周四",
  5: "周五",
  6: "周六",
  7: "周日",
};

function pad2(n) {
  return String(Number(n)).padStart(2, "0");
}

function formatDow(dow) {
  if (dow === "*") return "";
  if (dow === "1-5") return "工作日";
  if (dow === "6,0" || dow === "0,6" || dow === "6-7") return "周末";
  const parts = dow.split(",").map((p) => {
    if (p.includes("-")) {
      const [a, b] = p.split("-");
      return `${DOW_NAMES[a] || a}至${DOW_NAMES[b] || b}`;
    }
    return DOW_NAMES[p] || `周${p}`;
  });
  return `每${parts.join("、")}`;
}

function formatMonths(mon) {
  if (mon === "*") return "";
  if (mon === "1,3,5,7,9,11") return "单月";
  if (mon === "2,4,6,8,10,12") return "双月";
  return `${mon}月`;
}

export function cronToHuman(raw) {
  if (!raw || typeof raw !== "string") return "未设置";
  let expr = raw.trim();
  // Strip Paseo's "cron:<expr> (Timezone)" wrapper if present.
  expr = expr.replace(/^cron:/i, "").replace(/\s*\([^)]+\)\s*$/, "").trim();

  if (expr.startsWith("@")) {
    const map = {
      "@hourly": "每小时",
      "@daily": "每天 00:00",
      "@midnight": "每天 00:00",
      "@weekly": "每周日 00:00",
      "@monthly": "每月 1 日 00:00",
      "@yearly": "每年 1 月 1 日",
      "@reboot": "开机启动",
    };
    return map[expr.toLowerCase()] || expr;
  }

  const parts = expr.split(/\s+/);
  if (parts.length !== 5) return expr;
  const [min, hour, dom, mon, dow] = parts;

  if (min.startsWith("*/") && hour === "*" && dom === "*" && mon === "*" && dow === "*") {
    return `每 ${min.slice(2)} 分钟`;
  }
  if (/^\d+$/.test(min) && hour.startsWith("*/") && dom === "*" && mon === "*" && dow === "*") {
    return `每 ${hour.slice(2)} 小时 :${pad2(min)}`;
  }
  if (/^\d+$/.test(min) && hour === "*" && dom === "*" && mon === "*" && dow === "*") {
    return `每小时 :${pad2(min)}`;
  }

  const timePart =
    /^\d+$/.test(min) && /^\d+$/.test(hour)
      ? `${pad2(hour)}:${pad2(min)}`
      : /^\d+$/.test(min) && /^\d+(,\d+)+$/.test(hour)
        ? hour
            .split(",")
            .map((h) => `${pad2(h)}:${pad2(min)}`)
            .join(" / ")
        : `${hour}:${min}`;

  if (dom === "*" && mon === "*" && dow === "*") {
    return `每天 ${timePart}`;
  }
  if (dom === "*" && mon === "*" && dow !== "*") {
    return `${formatDow(dow)} ${timePart}`;
  }
  if (dom !== "*" && mon === "*" && dow === "*") {
    return `每月 ${dom} 日 ${timePart}`;
  }
  if (dom !== "*" && mon !== "*" && dow === "*") {
    return `${formatMonths(mon)} ${dom} 日 ${timePart}`;
  }
  return expr;
}

const WEEKDAY_SHORT = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export function getTzParts(dateInput, timezone = "Asia/Shanghai") {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const map = {};
  for (const part of fmt.formatToParts(d)) {
    map[part.type] = part.value;
  }
  const wdMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour === "24" ? 0 : map.hour);
  const minute = Number(map.minute);
  const dow = wdMap[map.weekday] ?? d.getDay();
  return {
    year,
    month,
    day,
    hour,
    minute,
    dow,
    dateKey: `${year}-${pad2(month)}-${pad2(day)}`,
    md: `${pad2(month)}-${pad2(day)}`,
    clock: `${pad2(hour)}:${pad2(minute)}`,
    weekdayZh: WEEKDAY_SHORT[dow] || "",
  };
}

function getTzOffsetMs(epochMs, timezone = "Asia/Shanghai") {
  const p = getTzParts(epochMs, timezone);
  if (!p) return 0;
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
  const floored = Math.floor(epochMs / 60000) * 60000;
  return asUtc - floored;
}

function wallClockToEpochMs({ year, month, day, hour, minute }, timezone = "Asia/Shanghai") {
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const off1 = getTzOffsetMs(guess, timezone);
  const candidate = guess - off1;
  const off2 = getTzOffsetMs(candidate, timezone);
  return guess - off2;
}

export function parseTimestampToMs(raw, timezone = "Asia/Shanghai") {
  if (!raw || raw === "n/a" || raw === "—") return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim();
  if (!s) return null;

  // systemd wall-clock strings like "Tue 2026-12-08 08:30:00 CST" or "2026-12-08 08:30:00"
  const wallMatch = s.match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (wallMatch && !/\dT\d/.test(s)) {
    const ms = wallClockToEpochMs(
      {
        year: Number(wallMatch[1]),
        month: Number(wallMatch[2]),
        day: Number(wallMatch[3]),
        hour: Number(wallMatch[4]),
        minute: Number(wallMatch[5]),
      },
      timezone
    );
    return ms + (wallMatch[6] ? Number(wallMatch[6]) * 1000 : 0);
  }

  const parsed = Date.parse(s);
  return Number.isNaN(parsed) ? null : parsed;
}

function parseCronField(field, min, max, isDow = false) {
  const out = new Set();
  for (const part of String(field || "").split(",")) {
    const p = part.trim();
    if (!p) continue;
    const [rangePart, stepPart] = p.split("/");
    const step = stepPart ? Math.max(1, Number(stepPart)) : 1;
    if (!Number.isFinite(step)) continue;
    let start = min;
    let end = max;
    if (rangePart !== "*") {
      if (rangePart.includes("-")) {
        const [a, b] = rangePart.split("-").map(Number);
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        start = a;
        end = b;
      } else {
        const val = Number(rangePart);
        if (!Number.isFinite(val)) continue;
        start = val;
        end = stepPart ? max : val;
      }
    }
    for (let v = start; v <= end; v += step) {
      const norm = isDow && v === 7 ? 0 : v;
      if (norm >= min && norm <= max) out.add(norm);
    }
  }
  return out;
}

function normalizeSingleCronExpr(raw) {
  let expr = String(raw || "").trim();
  expr = expr.replace(/^cron:/i, "").replace(/\s*\([^)]+\)\s*$/, "").trim();
  const aliases = {
    "@hourly": "0 * * * *",
    "@daily": "0 0 * * *",
    "@midnight": "0 0 * * *",
    "@weekly": "0 0 * * 0",
    "@monthly": "0 0 1 * *",
    "@yearly": "0 0 1 1 *",
  };
  if (aliases[expr.toLowerCase()]) expr = aliases[expr.toLowerCase()];
  const parts = expr.split(/\s+/);
  if (parts.length !== 5) return null;
  const mins = parseCronField(parts[0], 0, 59);
  const hours = parseCronField(parts[1], 0, 23);
  const doms = parseCronField(parts[2], 1, 31);
  const mons = parseCronField(parts[3], 1, 12);
  const dows = parseCronField(parts[4], 0, 6, true);
  if (!mins.size || !hours.size || !doms.size || !mons.size || !dows.size) return null;
  return {
    mins: Array.from(mins).sort((a, b) => a - b),
    hours: Array.from(hours).sort((a, b) => a - b),
    doms,
    mons,
    dows,
    domWild: parts[2] === "*",
    dowWild: parts[4] === "*",
  };
}

export function computeCronNextRuns(rawExpr, { now = new Date(), timezone = "Asia/Shanghai", count = 4, horizonDays = 8 } = {}) {
  if (!rawExpr || typeof rawExpr !== "string") return [];
  const subExprs = rawExpr
    .split(";")
    .map((s) => normalizeSingleCronExpr(s))
    .filter(Boolean);
  if (subExprs.length === 0) return [];

  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const baseParts = getTzParts(nowMs, timezone);
  if (!baseParts) return [];

  const found = new Set();
  const baseMidnightUtc = Date.UTC(baseParts.year, baseParts.month - 1, baseParts.day);

  for (let dayOffset = 0; dayOffset <= horizonDays; dayOffset += 1) {
    const dayDate = new Date(baseMidnightUtc + dayOffset * 86400000);
    const year = dayDate.getUTCFullYear();
    const month = dayDate.getUTCMonth() + 1;
    const day = dayDate.getUTCDate();
    const dow = dayDate.getUTCDay();

    for (const spec of subExprs) {
      if (!spec.mons.has(month)) continue;
      const domOk = spec.doms.has(day);
      const dowOk = spec.dows.has(dow);
      const dayMatches =
        spec.domWild && spec.dowWild
          ? true
          : spec.domWild
            ? dowOk
            : spec.dowWild
              ? domOk
              : domOk || dowOk;
      if (!dayMatches) continue;

      for (const hour of spec.hours) {
        for (const minute of spec.mins) {
          const ts = wallClockToEpochMs({ year, month, day, hour, minute }, timezone);
          if (ts > nowMs + 15000) {
            found.add(ts);
          }
        }
      }
    }

    if (found.size >= count && dayOffset >= 1) {
      // Once we have collected all occurrences through at least tomorrow and enough items, stop early.
      const sorted = Array.from(found).sort((a, b) => a - b);
      if (sorted.length >= count) {
        return sorted.slice(0, count).map((ms) => new Date(ms).toISOString());
      }
    }
  }

  return Array.from(found)
    .sort((a, b) => a - b)
    .slice(0, count)
    .map((ms) => new Date(ms).toISOString());
}

export function formatRelativeEta(targetMs, nowMs = Date.now()) {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  if (diffSec <= 45) return "即将执行";
  const mins = Math.round(diffSec / 60);
  if (mins < 60) return `${mins} 分钟后`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) {
    return hours < 3 && remMins >= 10 ? `${hours} 小时 ${remMins} 分后` : `${hours} 小时后`;
  }
  const days = Math.round(hours / 24);
  return `${days} 天后`;
}

export function formatDayRelativeLabel(targetMs, nowMs = Date.now(), timezone = "Asia/Shanghai") {
  const nowP = getTzParts(nowMs, timezone);
  const tgtP = getTzParts(targetMs, timezone);
  if (!nowP || !tgtP) return "";
  const nowDay = Date.UTC(nowP.year, nowP.month - 1, nowP.day);
  const tgtDay = Date.UTC(tgtP.year, tgtP.month - 1, tgtP.day);
  const diffDays = Math.round((tgtDay - nowDay) / 86400000);
  if (diffDays === 0) return "今天";
  if (diffDays === 1) return "明天";
  if (diffDays === -1) return "昨天";
  if (diffDays > 1 && diffDays <= 6) return tgtP.weekdayZh;
  return tgtP.md;
}
