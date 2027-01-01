export function makeLocalId(prefix = "item") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Splits `request` into non-overlapping plain-text and quote-highlight segments
 * using each point's `start` and `end` character offsets.
 */
export function buildHighlightedSegments(request, points) {
  if (!request) return [];
  const valid = (points || [])
    .filter(
      (p) =>
        p &&
        p.label !== "Missing" &&
        typeof p.start === "number" &&
        typeof p.end === "number" &&
        p.start >= 0 &&
        p.end > p.start &&
        p.end <= request.length
    )
    .sort((a, b) => a.start - b.start || a.end - a.start - (b.end - b.start));

  if (valid.length === 0) {
    return [{ type: "text", text: request, key: "txt-0" }];
  }

  // Group points that share exact [start, end)
  const grouped = [];
  for (const pt of valid) {
    const last = grouped[grouped.length - 1];
    if (last && last.start === pt.start && last.end === pt.end) {
      last.points.push(pt);
    } else {
      grouped.push({ start: pt.start, end: pt.end, points: [pt] });
    }
  }

  const segments = [];
  let cursor = 0;

  for (const span of grouped) {
    const segStart = Math.max(cursor, span.start);
    if (segStart >= span.end) continue;

    if (segStart > cursor) {
      segments.push({
        type: "text",
        text: request.slice(cursor, segStart),
        key: `txt-${cursor}-${segStart}`
      });
    }

    segments.push({
      type: "highlight",
      text: request.slice(segStart, span.end),
      points: span.points,
      key: `hl-${segStart}-${span.end}`
    });

    cursor = span.end;
  }

  if (cursor < request.length) {
    segments.push({
      type: "text",
      text: request.slice(cursor),
      key: `txt-${cursor}-${request.length}`
    });
  }

  return segments;
}

/**
 * Builds an editable brief strictly from Confirmed points and client answers.
 * Any area without Confirmed details defaults to "To be confirmed".
 */
export function syncBriefFromPoints(points, answers, existingBrief) {
  const safePoints = Array.isArray(points) ? points : [];
  const safeAnswers = answers && typeof answers === "object" ? answers : {};
  const existingMap = new Map(
    (existingBrief?.sections || []).map((sec) => [sec.area, sec])
  );

  const areas = [];
  for (const pt of safePoints) {
    const areaName = pt.area || "General";
    if (!areas.includes(areaName)) {
      areas.push(areaName);
    }
  }
  if (areas.length === 0) {
    areas.push("Project Scope");
  }

  const sections = areas.map((area) => {
    const prev = existingMap.get(area);
    if (prev && prev.userEdited) {
      return prev;
    }

    const areaPoints = safePoints.filter(
      (p) => (p.area || "General") === area
    );
    const confirmedPoints = areaPoints.filter((p) => p.label === "Confirmed");
    const hasUnresolved = areaPoints.some((p) => p.label !== "Confirmed");

    let text = "To be confirmed";
    if (confirmedPoints.length > 0) {
      const lines = confirmedPoints.map((pt) => {
        const ans = safeAnswers[pt.id];
        if (ans && ans.trim()) {
          return `${pt.statement} — Client answer: ${ans.trim()}`;
        }
        return pt.statement;
      });
      if (hasUnresolved) {
        lines.push("Remaining details: To be confirmed");
      }
      text = lines.join("\n");
    }

    return {
      id: prev?.id || makeLocalId("sec"),
      area,
      text,
      userEdited: false
    };
  });

  return {
    sections,
    additionalNotes: existingBrief?.additionalNotes || ""
  };
}

export function buildInitialChecklist(points) {
  return (points || [])
    .filter((p) => p.label === "Confirmed")
    .map((p) => ({
      id: makeLocalId("chk"),
      text: p.statement,
      done: false,
      pointId: p.id
    }));
}

export function formatBriefPlainText(brief, checklist) {
  const lines = ["PROJECT BRIEF", "=============", ""];
  const sections = brief?.sections || [];

  if (sections.length === 0) {
    lines.push("To be confirmed", "");
  } else {
    for (const sec of sections) {
      lines.push(sec.area.toUpperCase());
      lines.push(sec.text && sec.text.trim() ? sec.text.trim() : "To be confirmed");
      lines.push("");
    }
  }

  if (brief?.additionalNotes && brief.additionalNotes.trim()) {
    lines.push("NOTES");
    lines.push(brief.additionalNotes.trim());
    lines.push("");
  }

  lines.push("DELIVERABLES CHECKLIST");
  lines.push("----------------------");
  if (!checklist || checklist.length === 0) {
    lines.push("- To be confirmed");
  } else {
    for (const item of checklist) {
      lines.push(`- [${item.done ? "x" : " "}] ${item.text}`);
    }
  }

  return lines.join("\n");
}

export function formatSelectedQuestionsPlainText(questions) {
  const selected = [...(questions || [])]
    .filter((q) => q.selected)
    .sort((a, b) => Number(a.priority || 999) - Number(b.priority || 999));

  return selected.map((q, idx) => `${idx + 1}. ${q.text}`).join("\n");
}
