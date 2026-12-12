/* albero di Natale a 3 piani, max 5 palline per riga (piani: 1,2,3 · 2,3,4 · 5,5) */
const TREE_TIERS = [
  [1, 2, 3],
  [2, 3, 4],
  [5, 5],
];
/* sagoma da vero abete: rami a zig-zag sui lati e bordo inferiore a "frange" */
function branchy(t) {
  const e = DECOR[t].edge,
    L = [],
    R = [],
    N = 8;
  for (let i = 0; i <= N; i++) {
    const f = i / N,
      [a, b] = e(f),
      o = i % 2 ? 0 : 3.5;
    L.push([Math.max(0, a - o), f * 100]);
    R.push([Math.min(100, b + o), f * 100]);
  }
  const top =
    t == 2
      ? [
          [e(0)[0], 0],
          [e(0)[1], 0],
        ]
      : [[50, 0]];
  const bot = [];
  for (let i = 10; i >= 0; i--)
    bot.push([R[N][0] + (L[N][0] - R[N][0]) * (1 - i / 10), i % 2 ? 91 : 100]);
  const pts = [
    ...top.slice(0, 1),
    ...(top.length > 1 ? [top[1]] : []),
    ...R.slice(1),
    ...bot,
    ...L.slice(0, -1).reverse().slice(0, -1),
  ];
  return (
    "polygon(" +
    pts.map((p) => p[0].toFixed(1) + "% " + p[1].toFixed(1) + "%").join(",") +
    ")"
  );
}
