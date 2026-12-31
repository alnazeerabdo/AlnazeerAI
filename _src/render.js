// يصوّر النموذج إلى صور ثابتة. الاستعمال: node _src/render.js <rocket.js المحزوم> <مجلد الإخراج>
const { chromium } = require('playwright'), fs = require('fs'), [, , JS, OUT] = process.argv;
(async () => {
  const b = await chromium.launch();
  async function shot(name, w, h, o) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    fs.writeFileSync(OUT + '/s.html', `<!doctype html><style>body{margin:0}#rocket{position:fixed;inset:0;width:100%;height:100%}.dock{height:${h}px;width:${w}px}</style><body><div data-pin><div class="dock" data-k="${o.k || 'build'}" data-size="${o.size}"></div></div><script>window.ROCKET_STILL=1;Object.assign(window,${JSON.stringify(o.win || {})})</script><script src="file://${JS}"></script>`);
    await p.goto('file://' + OUT + '/s.html');
    for (const [n, yaw] of o.yaws || [[name, o.yaw]]) { await p.evaluate(([s, y]) => { window.YAW = y; rocketShot(s, 0); }, [o.stage === undefined ? -1 : o.stage, yaw]); await p.screenshot({ path: `${OUT}/${n}.png`, omitBackground: true }); }
    await p.close();
  }
  const yaws = []; for (let i = 0; i < 31; i++) yaws.push(['f' + String(i).padStart(2, 0), (i - 15) * 4 * Math.PI / 180]);
  await shot('f', 480, 800, { size: .87, win: { NOPAD: 1 }, yaws });
  await shot('pad', 1260, 1400, { size: .62, win: { NOSHIP: 1 } });
  const S = [[.5, 0], [1.75, .3], [2.2, -.35], [3.5, .25], [4.6, .3], [5.8, .3]];
  for (let i = 0; i < 6; i++) await shot('stage-' + (i + 1), 900, 900, { size: i === 3 ? .66 : .74, k: i === 3 ? 'x' : 'build', stage: i === 3 ? -1 : S[i][0], yaw: S[i][1], win: { NOPAD: 1, WIRE: 0x15110A, NOLAND: i === 3 ? 1 : 0 } });
  await shot('fly', 1003, 1320, { size: .5, k: 'x', yaw: 0, win: { NOPAD: 1, NOLAND: 1 } });
  await shot('svc-pad', 1260, 1400, { size: .62, yaw: .3 });
  await shot('svc-orbit', 900, 1000, { size: .72, stage: 4.6, yaw: .3, win: { NOPAD: 1 } });
  await b.close();
})();
