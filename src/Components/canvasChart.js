import { CURVE_IDS } from "./constants";
import { CURVE_INFO, curveLegendLabel } from "./units";
import { getTranslations, t, unitLabel } from "./translations";
import { LT_X_MIN_K, LT_X_MAX_K, LT_X_TICKS, LAMBDA_Y_MIN, LAMBDA_Y_MAX, CHART_THEME as C, buildChartModel, formatTick, traceSmoothPath, seriesOffsetPx, markerRadius } from "./chartUtils";

const TAU = Math.PI * 2;
const FONT = "monospace";

function pill(ctx, x, y, w, h, { fill, stroke, lineWidth = 1.5, dashed = false }) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + r, r, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.setLineDash(dashed ? [4, 3] : []);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function marker(ctx, x, y, r, color, sc) {
  ctx.fillStyle = color;
  ctx.strokeStyle = C.marker;
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (sc) {
    const d = r * 1.35;
    ctx.moveTo(x, y - d);
    ctx.lineTo(x + d, y);
    ctx.lineTo(x, y + d);
    ctx.lineTo(x - d, y);
    ctx.closePath();
  } else {
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fill();
  ctx.stroke();
}

export function drawChartScreen(ctx, w, h, state) {
  const L = getTranslations(state.language);
  const model = buildChartModel(state);
  const { range, series, meta, curveInfo, sweeping } = model;
  const k = w / 1024;

  ctx.setLineDash([]);
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(0, 0, w, h);

  const pillH = 34 * k;
  const pillGap = 6 * k;
  const pillW = (w - 2 * 12 * k - pillGap * (CURVE_IDS.length - 1)) / CURVE_IDS.length;
  ctx.textBaseline = "middle";
  CURVE_IDS.forEach((id, i) => {
    const info = CURVE_INFO[id];
    const active = id === state.curve;
    const shown = state.curveVisible[id] !== false;
    const n = state.recorded[id] ? state.recorded[id].length : 0;
    const x = 12 * k + i * (pillW + pillGap);
    const y = 10 * k;
    pill(ctx, x, y, pillW, pillH, {
      fill: active ? `${info.color}40` : "#161b24",
      stroke: shown ? info.color : "#3a4352",
      lineWidth: active ? 2.2 : 1.2,
      dashed: !shown,
    });
    ctx.beginPath();
    ctx.arc(x + 13 * k, y + pillH / 2, 5 * k, 0, TAU);
    if (shown) {
      ctx.fillStyle = info.color;
      ctx.fill();
    } else {
      ctx.strokeStyle = info.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.textAlign = "left";
    ctx.font = `${active ? "700" : "500"} ${15 * k}px ${FONT}`;
    ctx.fillStyle = active ? "#f8fafc" : shown ? "#cbd5e1" : "#64748b";
    ctx.fillText(curveLegendLabel(L, id), x + 24 * k, y + pillH / 2 + 1);
    ctx.font = `${12 * k}px ${FONT}`;
    ctx.fillStyle = "#64748b";
    ctx.textAlign = "right";
    ctx.fillText(String(n), x + pillW - 8 * k, y + pillH / 2 + 1);
  });

  const x0 = 92 * k;
  const x1 = w - 26 * k;
  const y0 = 66 * k;
  const y1 = h - 58 * k;
  const X = (t) => x0 + ((t - LT_X_MIN_K) / (LT_X_MAX_K - LT_X_MIN_K)) * (x1 - x0);
  const Y = (v) => y1 - ((v - LAMBDA_Y_MIN) / (LAMBDA_Y_MAX - LAMBDA_Y_MIN)) * (y1 - y0);

  ctx.font = `${16 * k}px ${FONT}`;
  ctx.lineWidth = 1;
  ctx.strokeStyle = C.grid;
  ctx.fillStyle = C.textMuted;
  ctx.textAlign = "center";
  for (const t of LT_X_TICKS) {
    ctx.beginPath();
    ctx.moveTo(X(t), y0);
    ctx.lineTo(X(t), y1);
    ctx.stroke();
    ctx.fillText(String(t), X(t), y1 + 20 * k);
  }
  ctx.textAlign = "right";
  for (const v of range.ticks) {
    ctx.beginPath();
    ctx.moveTo(x0, Y(v));
    ctx.lineTo(x1, Y(v));
    ctx.stroke();
    ctx.fillText(formatTick(v, range.step), x0 - 10 * k, Y(v));
  }
  ctx.fillStyle = C.text;
  ctx.font = `${19 * k}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(`T, ${unitLabel(L, "K")}`, (x0 + x1) / 2, h - 14 * k);
  ctx.save();
  ctx.translate(22 * k, (y0 + y1) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`λ, ${unitLabel(L, meta.symbol)}`, 0, 0);
  ctx.restore();

  ctx.strokeStyle = C.zeroLine;
  ctx.beginPath();
  ctx.moveTo(x0, Y(0));
  ctx.lineTo(x1, Y(0));
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 - 8 * k, y0 - 8 * k, x1 - x0 + 16 * k, y1 - y0 + 16 * k);
  ctx.clip();

  const ordered = series.map((s, i) => ({ s, i })).sort((a, b) => Number(a.s.active) - Number(b.s.active));
  for (const { s, i } of ordered) {
    const off = seriesOffsetPx(i, series.length, 1.4 * k);
    const pts = s.points.map((p) => ({ x: X(p.t), y: Math.min(y1, Y(p.v) + off), sc: p.sc }));
    if (pts.length >= 2 && s.complete) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = (s.active ? 4 : 3) * k;
      ctx.lineJoin = "round";
      ctx.beginPath();
      traceSmoothPath(ctx, pts, y1);
      ctx.stroke();
    }
    const r = markerRadius(pts.length, 6 * k, 2.6 * k);
    for (const q of pts) marker(ctx, q.x, q.y, r, s.color, q.sc);

    if (s.active && sweeping && pts.length) {
      const q = pts[pts.length - 1];
      ctx.fillStyle = `${s.color}33`;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 12 * k, 0, TAU);
      ctx.fill();
    }
  }

  const live = model.live;
  if (live.active) {
    const cx = Math.min(x1, Math.max(x0, X(live.T)));
    const cy = Math.min(y1, Y(live.lambda));
    ctx.save();
    ctx.setLineDash([6 * k, 5 * k]);
    ctx.strokeStyle = `${curveInfo.color}99`;
    ctx.lineWidth = 1.5 * k;
    ctx.beginPath();
    ctx.moveTo(cx, y0);
    ctx.lineTo(cx, y1);
    ctx.stroke();
    ctx.restore();
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 160);
    ctx.fillStyle = `${curveInfo.color}${pulse > 0.5 ? "55" : "33"}`;
    ctx.beginPath();
    ctx.arc(cx, cy, (14 + 4 * pulse) * k, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = curveInfo.color;
    ctx.lineWidth = 2.5 * k;
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5 * k, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  ctx.textAlign = "right";
  ctx.font = `${15 * k}px ${FONT}`;
  ctx.fillStyle = C.textMuted;

  ctx.strokeStyle = C.axis;
  ctx.lineWidth = 2 * k;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0, y1);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  if (model.isEmpty || model.allHidden) {
    ctx.fillStyle = "#64748b";
    ctx.font = `${17 * k}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(t(L, model.allHidden ? "chartAllHidden" : "chartEmptyHintLambda"), (x0 + x1) / 2, (y0 + y1) / 2);
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}
