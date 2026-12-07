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
