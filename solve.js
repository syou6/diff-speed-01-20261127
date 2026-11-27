// Fast drop-in for makefun-diff 1.0.0: integer-id Myers, banded wavefront,
// exact deletion-wins-ties backtracking. All state is per run() call.

function myers(A, B, N, M, Dg) {
  const kStar = N - M;
  const Vs = [];
  const V0 = new Int32Array(5);
  V0[0] = V0[1] = V0[3] = V0[4] = -1;
  let x = 0, y = 0;
  while (x < N && y < M && A[x] === B[y]) { x++; y++; }
  V0[2] = x;
  Vs.push(V0);
  if (x === N && y === M) return { D: 0, Vs, kFinal: 0 };
  for (let d = 1; d <= Dg; d++) {
    const V = new Int32Array(2 * d + 5);
    V[0] = V[1] = V[2 * d + 3] = V[2 * d + 4] = -1;
    const Vp = Vs[d - 1];
    let klo = Math.max(-d, kStar - (Dg - d));
    let khi = Math.min(d, kStar + (Dg - d));
    if (((klo - d) & 1) !== 0) klo++;
    if (((khi - d) & 1) !== 0) khi--;
    if (klo > khi) return null;
    for (let k = klo; k <= khi; k += 2) {
      const rd = k + d;
      const xDel = Vp[rd];
      const xIns = Vp[rd + 2];
      const canDel = xDel !== -1 && xDel < N;
      const canIns = xIns !== -1 && (xIns - k - 1) < M;
      let xx;
      if (canDel && (!canIns || xDel + 1 >= xIns)) xx = xDel + 1;
      else if (canIns) xx = xIns;
      else { V[rd + 2] = -1; continue; }
      let yy = xx - k;
      while (xx < N && yy < M && A[xx] === B[yy]) { xx++; yy++; }
      V[rd + 2] = xx;
      if (xx === N && yy === M) {
        Vs.push(V);
        return { D: d, Vs, kFinal: k };
      }
    }
    Vs.push(V);
  }
  return null;
}

export function run(input) {
  const lines = [];
  const map = new Map();
  const cntO = [];
  const cntN = [];

  function tokenize(text, counts) {
    const ids = [];
    const len = text.length;
    let start = 0;
    while (start < len) {
      const nl = text.indexOf('\n', start);
      const end = nl === -1 ? len : nl + 1;
      const line = text.slice(start, end);
      let id = map.get(line);
      if (id === undefined) {
        id = lines.length;
        lines.push(line);
        map.set(line, id);
        cntO.push(0);
        cntN.push(0);
      }
      counts[id]++;
      ids.push(id);
      start = end;
    }
    return Int32Array.from(ids);
  }

  const a = tokenize(input.old, cntO);
  const b = tokenize(input.new, cntN);
  const n = a.length, m = b.length;
  let E = 0;
  for (let i = 0; i < cntO.length; i++) E += Math.abs(cntO[i] - cntN[i]);

  let p = 0;
  while (p < n && p < m && a[p] === b[p]) p++;
  let s = 0;
  while (s < n - p && s < m - p && a[n - 1 - s] === b[m - 1 - s]) s++;
  const N = n - p - s, M = m - p - s;
  const A = a.subarray(p, p + N);
  const B = b.subarray(p, m - s);

  const runs = [];
  function pushRun(kind, count) {
    if (count === 0) return;
    const last = runs.length ? runs[runs.length - 1] : null;
    if (last && last[0] === kind) last[1] += count;
    else runs.push([kind, count]);
  }

  if (N === 0 && M === 0) {
    pushRun(0, p);
  } else if (N === 0) {
    pushRun(0, p); pushRun(2, M); pushRun(0, s);
  } else if (M === 0) {
    pushRun(0, p); pushRun(1, N); pushRun(0, s);
  } else {
    let Dg = Math.min(E + 2300, N + M);
    if (Dg < Math.abs(N - M)) Dg = Math.abs(N - M);
    let res = myers(A, B, N, M, Dg);
    if (res === null) res = myers(A, B, N, M, N + M);
    const { D, Vs } = res;
    let k = res.kFinal;
    const ops = [];
    for (let d = D; d >= 1; d--) {
      const Vp = Vs[d - 1];
      const xDel = Vp[k + d];
      const xIns = Vp[k + d + 2];
      const canDel = xDel !== -1 && xDel < N;
      const canIns = xIns !== -1 && (xIns - k - 1) < M;
      const prevX = Vs[d][k + d + 2];
      let kind, x0;
      if (canDel && (!canIns || xDel + 1 >= xIns)) {
        kind = 1; x0 = xDel + 1; k = k - 1;
      } else {
        kind = 2; x0 = xIns; k = k + 1;
      }
      ops.push(kind, prevX - x0);
    }
    pushRun(0, p);
    pushRun(0, Vs[0][2]);
    for (let i = ops.length - 2; i >= 0; i -= 2) {
      pushRun(ops[i], 1);
      pushRun(0, ops[i + 1]);
    }
    pushRun(0, s);
  }

  // Changes
  let o = 0, q = 0, deleted = 0, inserted = 0;
  const changes = [];
  for (let i = 0; i < runs.length; i++) {
    const kind = runs[i][0], count = runs[i][1];
    if (kind === 0) { o += count; q += count; continue; }
    let c = changes.length ? changes[changes.length - 1] : null;
    if (!c || c.o + c.dels !== o || c.p + c.ins !== q) {
      c = { o, p: q, dels: 0, ins: 0 };
      changes.push(c);
    }
    if (kind === 1) { c.dels += count; o += count; deleted += count; }
    else { c.ins += count; q += count; inserted += count; }
  }

  // Hunks
  const hunks = [];
  let cur = null;
  for (let i = 0; i < changes.length; i++) {
    const c = changes[i];
    if (cur) {
      const prev = cur[cur.length - 1];
      if (c.o - (prev.o + prev.dels) <= 6) { cur.push(c); continue; }
    }
    cur = [c];
    hunks.push(cur);
  }

  const out = [
    `makefun-diff/1 old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`,
  ];
  function put(op, line) {
    if (line.charCodeAt(line.length - 1) === 10) out.push(op, line);
    else out.push(op + line + '\n%\n');
  }
  for (let h = 0; h < hunks.length; h++) {
    const hk = hunks[h];
    const first = hk[0], last = hk[hk.length - 1];
    const oldStart = Math.max(0, first.o - 3);
    const newStart = first.p - (first.o - oldStart);
    const after = Math.min(3, n - (last.o + last.dels));
    const oldEnd = last.o + last.dels + after;
    const newEnd = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);
    let at = oldStart;
    for (let j = 0; j < hk.length; j++) {
      const c = hk[j];
      for (; at < c.o; at++) put('=', lines[a[at]]);
      for (let i = 0; i < c.dels; i++) put('-', lines[a[c.o + i]]);
      for (let i = 0; i < c.ins; i++) put('+', lines[b[c.p + i]]);
      at = c.o + c.dels;
    }
    for (; at < oldEnd; at++) put('=', lines[a[at]]);
  }
  return out.join('');
}
