/* data.js - defaults, climate normals, task library and the seed data for the farm */
(function (root) {
  'use strict';
  const COST_CATS = ['Start-up investment', 'Planting inputs', 'Field costs', 'Picking, packaging & transport', 'Land lease & overheads', 'Other costs'];
  const NORMALS = [
    { m: 'Jan', high: 32, low: 25, rain: 95, rainy: 8, rh: 80, phase: 'Hot & drying', et0: 4.9, focus: 'Short-rain tail, heat builds. Watch heat stress, whitefly and mites. Keep irrigation ready.' },
    { m: 'Feb', high: 33, low: 25, rain: 70, rainy: 6, rh: 78, phase: 'Hot & drying', et0: 5.0, focus: 'Hottest month (highs about 33 C). Flower drop risk above 35 C. Irrigate early, mulch, shade the nursery.' },
    { m: 'Mar', high: 32, low: 24, rain: 150, rainy: 11, rh: 82, phase: 'Long rains onset', et0: 4.8, focus: 'Long rains start mid-March. Clear and deepen drains, bed up, prepare disease prevention.' },
    { m: 'Apr', high: 30, low: 23, rain: 220, rainy: 16, rh: 86, phase: 'Long rains (masika)', et0: 4.1, focus: 'Wettest month. Waterlogging, fungal and bacterial disease peak. Spray only in dry windows.' },
    { m: 'May', high: 30, low: 23, rain: 145, rainy: 14, rh: 81, phase: 'Long rains (masika)', et0: 3.7, focus: 'Rains easing, humidity still high. Disease watch continues; weed flush.' },
    { m: 'Jun', high: 29, low: 21, rain: 38, rainy: 6, rh: 78, phase: 'Cool dry season', et0: 3.6, focus: 'Cooler and drier. Move to scheduled irrigation. Good weather for harvest and drying.' },
    { m: 'Jul', high: 28, low: 20, rain: 30, rainy: 5, rh: 77, phase: 'Cool dry season', et0: 3.7, focus: 'Cool nights, slow growth for peppers. Irrigate by schedule; mulch.' },
    { m: 'Aug', high: 29, low: 20, rain: 25, rainy: 4, rh: 75, phase: 'Cool dry season', et0: 4.1, focus: 'Coldest nights (about 20 C). Maintain irrigation; watch mites and whitefly.' },
    { m: 'Sep', high: 29, low: 21, rain: 27, rainy: 4, rh: 73, phase: 'Cool dry season', et0: 4.6, focus: 'Driest month, lowest humidity. Reliable irrigation is critical.' },
    { m: 'Oct', high: 30, low: 22, rain: 55, rainy: 6, rh: 74, phase: 'Short rains (vuli)', et0: 4.9, focus: 'Short rains begin. Prepare nursery and drains; plan transplanting around the first reliable rains.' },
    { m: 'Nov', high: 31, low: 23, rain: 110, rainy: 10, rh: 78, phase: 'Short rains (vuli)', et0: 4.9, focus: 'Humid and showery. Good transplanting window with irrigation backup; watch fungal disease.' },
    { m: 'Dec', high: 31, low: 23, rain: 110, rainy: 10, rh: 81, phase: 'Short rains (vuli)', et0: 4.9, focus: 'Short rains continue, humidity about 81%. Keep drains open; heat returns in January.' }
  ];
  const PLAYBOOK = [
    { phase: 'Short rains (vuli)', line: 'Oct-Dec: showery and humid (RH about 78-81%), highs about 31 C.',
      daily: 'Record the weather. Check drains after every shower. Scout for leaf spots, wilt and virus. Irrigate only as the app suggests (rain counts). Harvest between showers.',
      weekly: 'Weed after each rain flush. Split fertiliser doses and avoid applying before heavy rain. Spray only on dry, calm mornings. Replace waterlogged plants.',
      monthly: 'Re-dig drains. Check nursery drainage. Compare rain with normal. Read the water and power meters. Plan the next transplanting.',
      watch: 'Root rot and fungal disease in wet spells; erosion on slopes.' },
    { phase: 'Hot & drying', line: 'Jan-Feb: hottest, highs about 32-33 C, showers fade.',
      daily: 'Irrigate early morning at the suggested pump hours. Look for heat stress (flower drop, leaf scorch). Scout whitefly, thrips and mites.',
      weekly: 'Check mulch and drip lines. Fertigate lightly. Shade the nursery. Compare water used with the estimate.',
      monthly: 'Service pump and filters. Check water source level. Read the meters. Compare harvest with plan.',
      watch: 'Highs of 35 C or more drop flowers; mites and whitefly build up; peak water and power use.' },
    { phase: 'Long rains onset', line: 'March: heat breaks, long rains start mid-month.',
      daily: 'Check the forecast every day. Clear drains. Protect the nursery from heavy rain.',
      weekly: 'Bed up or ridge for drainage. Start the preventive disease programme. Stock fungicide and bactericide.',
      monthly: 'Check roads, drains and storage before the rains. Decide planting dates.',
      watch: 'First heavy storms flood low blocks; power cuts in storms.' },
    { phase: 'Long rains (masika)', line: 'Apr-May: wettest (April over 250 mm), humidity 81-86%.',
      daily: 'Hold spraying and fertiliser during rain. Scout for blight, leaf spot and wilt; remove infected plants. Harvest ripe fruit promptly. Little or no irrigation.',
      weekly: 'Weed (flush). Stake and earth up plants. Spray in dry windows. Check roads and storage.',
      monthly: 'Review disease losses. Rotate blocks. Compare rain with normal. Plan dry-season irrigation.',
      watch: 'Peak disease pressure; fruit rot; waterlogging.' },
    { phase: 'Cool dry season', line: 'Jun-Sep: cooler (nights about 20 C), driest in September.',
      daily: 'Irrigate at the suggested pump hours. Scout mites and whitefly. Harvest and cool or dry fruit.',
      weekly: 'Mulch, weed and fertigate lightly. Maintain pump and filters. Check for leaks against the meter.',
      monthly: 'Soil test and compost. Stock take. Service equipment. Read the meters. Plan next season sowing.',
      watch: 'Slow growth in cool nights; mites favoured by dry air.' }
  ];
  const TASKS = [
    ['d1', 'Daily', 'Check the weather and rain; irrigate at the suggested pump hours', 'Operator'],
    ['d2', 'Daily', 'Early walk-round: scout for pests (whitefly, aphids, thrips, mites) and disease (wilt, leaf spot, virus)', 'Operator'],
    ['d3', 'Daily', 'Check drains and standing water after rain', 'Operator'],
    ['d4', 'Daily', 'Harvest ripe fruit; weigh; keep cool and shaded', 'Operator'],
    ['d5', 'Daily', 'Check pump, filters and drip lines for leaks', 'Operator'],
    ['d6', 'Daily', 'Close the day with your initials', 'Operator'],
    ['w1', 'Weekly', 'Read the water and electricity meters (end of week)', 'Manager'],
    ['w2', 'Weekly', 'Weed and clean borders', 'Operator'],
    ['w3', 'Weekly', 'Fertiliser or fertigation round (split doses)', 'Operator'],
    ['w4', 'Weekly', 'Spray programme based on scouting (rotate products, dry calm weather)', 'Operator'],
    ['w5', 'Weekly', 'Prune, stake, earth up; remove diseased plants', 'Operator'],
    ['w6', 'Weekly', 'Check irrigation system and pump', 'Operator'],
    ['w7', 'Weekly', 'Check chemical, fertiliser and seed stock', 'Manager'],
    ['w8', 'Weekly', 'Review the 8-day forecast and plan the week', 'Manager'],
    ['m1', 'Monthly', 'Soil moisture and pH check; leaf or soil test if needed', 'Manager'],
    ['m2', 'Monthly', 'Service the pump(s) and clean filters', 'Operator'],
    ['m3', 'Monthly', 'Check water source level and quality', 'Manager'],
    ['m4', 'Monthly', 'Compost or mulch top-up', 'Operator'],
    ['m5', 'Monthly', 'Calibrate the sprayer; service equipment', 'Operator'],
    ['m6', 'Monthly', 'Stock take of inputs', 'Manager'],
    ['m7', 'Monthly', 'Team meeting: safety, protective gear, training', 'Manager'],
    ['m8', 'Monthly', 'Finance review (include the electricity or fuel bill) against the budget', 'Manager']
  ];
  const WEEKLY_CHECKS = [['weeding', 'Weeding done'], ['fert', 'Fertiliser round done'], ['spray', 'Spray programme done'], ['prune', 'Pruning / staking done'], ['irr', 'Irrigation & pump checked'], ['stock', 'Chemical & seed stock checked']];
  const MONTHLY_CHECKS = [['soil', 'Soil moisture / pH checked'], ['compost', 'Compost or mulch added'], ['sprayer', 'Sprayer calibrated'], ['equip', 'Pump & equipment serviced'], ['water', 'Water source checked'], ['stock', 'Stock take done'], ['meeting', 'Team meeting held'], ['finance', 'Finance review done']];
  const WEATHER_MAP = [{ name: 'Sunny', mm: 0 }, { name: 'Partly cloudy', mm: 0 }, { name: 'Cloudy', mm: 0 }, { name: 'Light showers', mm: 3 }, { name: 'Rain', mm: 8 }, { name: 'Heavy rain', mm: 25 }, { name: 'Storm', mm: 40 }];
  const MARKET_ROWS = [
    { crop: 0, source: 'Kenya - farm-gate fresh chilli / habanero', price: 160, cur: 'KES', asOf: '2026', note: 'KSh 120-200 per kg; midpoint used' },
    { crop: 0, source: "Rwanda - farmer price, fresh chilli (bird's eye)", price: 1550, cur: 'RWF', asOf: '2024', note: 'RWF 600 minimum (2024) to RWF 2,500 (earlier report); midpoint' },
    { crop: 0, source: 'Tanzania - ESTIMATE (no published farm-gate series found)', price: 3550, cur: 'TZS', asOf: 'Nov 2026', note: 'Placeholder about 1.00/kg; replace with your buyer quote' },
    { crop: 1, source: 'Kenya - farm-gate green bell pepper (California Wonder)', price: 90, cur: 'KES', asOf: '2026', note: 'KSh 60-120 per kg; midpoint used' },
    { crop: 1, source: 'Uganda - Kampala market guide price, green pepper', price: 4000, cur: 'UGX', asOf: 'Nov 2025', note: 'UGX 3,000-5,000 per kg; midpoint used' },
    { crop: 1, source: 'Tanzania - ESTIMATE (no published farm-gate series found)', price: 2840, cur: 'TZS', asOf: 'Nov 2026', note: 'Cross-check: fresh vegetables retail TZS 1,887-5,570/kg' }
  ];
  const FX_DEFAULT = { GBP: 1, TZS: 3550, KES: 174, UGX: 5000, RWF: 1950, USD: 1.33 };
  const SEASONAL_PEPPER = [0.97, 1.10, 1.10, 1.10, 1.00, 0.97, 0.97, 0.97, 0.97, 0.97, 0.97, 0.97];
  const flat = () => Array(12).fill(1);
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function blankCrop(name) {
    return { name: name || '', basis: 'Season', acres: null, yieldPer: null, loss: null, price: null, transplant: null, lag: null, duration: null,
      seed: null, prep: null, fert: null, labour: null, irrig: null, pest: null, pick: null, pack: null, transport: null };
  }
  let SEED_USER = null;
  function setSeed(s) { SEED_USER = s; }
  function baseOps() {
    return {
      seasonStart: '2026-11-23', useLive: true,
      pumps: [{ name: 'Main pump', type: 'Electric', kw: 2.2, fuel: 0, flow: 12 }, { name: 'Second pump', type: 'Electric', kw: 0, fuel: 0, flow: 0 }],
      eff: 90, kc: 0.9, effRain: 80, ignore: 2, tariff: 292, vat: 18, diesel: 4333, currency: 'TZS', meter0: { water: null, power: null },
      labour: { workers: 2, hours: 8, sundayRest: true },
      th: { heavy: 10, heat: 35, humid: 85, wetDays: 4, meterVar: 20 },
      blocks: [{ name: 'Block 1 - Habanero', crop: 'Habanero', acres: 1, planted: '' }, { name: 'Block 2 - Green pepper', crop: 'Green pepper', acres: 1, planted: '' }],
      weatherMap: JSON.parse(JSON.stringify(WEATHER_MAP)), normals: JSON.parse(JSON.stringify(NORMALS))
    };
  }
  function makeState(kind) {
    const s = {
      v: 1, _u: 0,
      settings: { farmName: 'My Chilli Farm', location: 'Bagamoyo, Pwani, Tanzania', lat: -6.4437, lon: 38.9021, manager: '', operators: '', pinHash: '', gist: { id: '', token: '', auto: false } },
      fin: {
        _u: 0, currency: '\u00a3', capital: 0, startMonth: '2026-11', priceMult: 1, yieldMult: 1, priceCase: 'Average', inflation: 0.05,
        crops: [blankCrop('Chilli (habanero)'), blankCrop('Green pepper'), blankCrop(''), blankCrop(''), blankCrop('')],
        seasonal: [flat(), SEASONAL_PEPPER.slice(), flat(), flat(), flat()],
        profile: [[0.10, 0.18, 0.22, 0.22, 0.18, 0.10, 0, 0, 0, 0, 0, 0], [0.25, 0.45, 0.30, 0, 0, 0, 0, 0, 0, 0, 0, 0], Array(12).fill(0), Array(12).fill(0), Array(12).fill(0)],
        farm: { lease: null, supervisor: null, admin: null, contingency: 0.10 }, startup: [],
        traffic: { lb: 30, low: 0, asAt: '', amber: 0.10, red: 0.25, buffer: 0 },
        payout: false, reinvest: false, recover: true,
        shareholders: [{ id: uid(), name: 'Samwel Mwamfupe', share: 0.6, started: '', reinvest: null, initial: 0 }, { id: uid(), name: 'Abdul Yusufu', share: 0.4, started: '', reinvest: null, initial: 0 }],
        market: { fx: Object.assign({}, FX_DEFAULT), rows: JSON.parse(JSON.stringify(MARKET_ROWS)).map(r => Object.assign({ id: uid() }, r)) }
      },
      cashbook: [], ops: baseOps(), days: {}, weekly: {}, monthly: {}, tasksDone: {}, live: { obs: {} }
    };
    if (kind === 'user' && SEED_USER) {
      const u = SEED_USER;
      s.fin.capital = u.capital; s.fin.startMonth = u.start.slice(0, 7);
      u.crops.forEach((c, i) => {
        const t = s.fin.crops[i]; if (!c.name && !t.name) return;
        t.basis = c.basis || 'Season'; t.acres = c.acres; t.yieldPer = c.yield_; t.loss = c.loss; t.transplant = c.transplant; t.lag = c.lag; t.duration = c.duration;
        ['seed', 'prep', 'fert', 'labour', 'irrig', 'pest', 'pick', 'pack', 'transport'].forEach(k => { t[k] = c[k]; });
      });
      s.fin.crops[0].price = u.crops[0].price;
      s.fin.farm = u.farm; s.fin.startup = u.startup.map(x => ({ id: uid(), name: x.name, qty: x.qty, unit: x.unit }));
      s.fin.traffic.lb = u.traffic.lb || 30; s.fin.traffic.amber = u.traffic.amber; s.fin.traffic.red = u.traffic.red; s.fin.traffic.buffer = u.traffic.buffer || 0;
      s.fin.payout = u.toggles.pay === 'Yes'; s.fin.reinvest = u.toggles.reinvest === 'Yes'; s.fin.recover = u.toggles.recover !== 'No';
      s.fin.inflation = u.inflation;
      s.cashbook = u.cashbook.map(e => ({ id: uid(), date: e.date || '', desc: e.desc || '', category: e.category || '', shareholder: e.shareholder || '', qty: e.qty, unit: e.unit, u: 0 }));
    }
    return s;
  }
  root.FarmData = { setSeed, hasSeed: () => !!SEED_USER, COST_CATS, NORMALS, PLAYBOOK, TASKS, WEEKLY_CHECKS, MONTHLY_CHECKS, WEATHER_MAP, MARKET_ROWS, FX_DEFAULT, uid, blankCrop, makeState, baseOps };
})(typeof window !== 'undefined' ? window : globalThis);
