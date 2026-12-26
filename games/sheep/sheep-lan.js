"use strict";
const E = require("./sheep-engine");
const { renderPens, revealOrder, guidePages: sharedGuidePages, sheepSvg } = require("./sheep-shared");
const SHEEP_ICON = '<span class="shp-sheep-icon">' + sheepSvg("#f4efe4", { label: "Sheep" }) + "</span>";
const { preparePrivateSheep, loadPrivateSheep, sheepVoiceContent, adultSheep } = require("./sheep-content");
const path = require("node:path"),
  fs = require("node:fs");
require("./sheep-questions");
const demo = globalThis.SheepQuestions;
const demoQuestions = () => [
  ...demo.filter((q) => q.type === "open"),
  ...globalThis.SheepDemoContext,
  ...(globalThis.SheepDemoPicks || []),
  ...(globalThis.SheepDemoRoom || []),
];
const demoPools = (order) => {
  const all = demoQuestions();
  return {
    open: order(all.filter((q) => q.type === "open")),
    binary: order(all.filter((q) => q.type === "choice" && q.answers.length === 2)),
    multi: order(all.filter((q) => q.type === "choice" && q.answers.length === 3)),
    pick: order(all.filter((q) => q.type === "pick")),
    room: order(all.filter((q) => q.type === "room")),
  };
};
const D = require("../../dialogue/sheep"),
  avatar = require("../../avatars/legacy-bridge"),
  guidePages = () => sharedGuidePages({ blob: (c) => avatar.render({ avatar: "colour:" + c }) }),
  cosmetics = require("../../avatars/cosmetics"),
  { randomBytes } = require("node:crypto");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]),
  cash = (n) => (n / 100).toLocaleString("en-GB", { style: "currency", currency: "GBP" }),
  fixed = (id) => D.lines.find((l) => l.id === id).text;
const shuffle = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function createSheepLan({
  now = Date.now,
  fast = false,
  onChange = () => {},
  onResult = () => {},
  prepareNames = () => {},
  nameProgress = () => null,
  cancelNames = () => {},
  chooseVoice = () => null,
  chooseSequence = () => null,
  prepareLive = () => {},
  presenterName = () => "Rich",
  luckyAvailable = () => false,
  luckyGrant = () => false,
  luckyRandom = Math.random,
  privatePackFile = fast ? null : path.join(__dirname, "../..", "sheep-private-packs.json"),
  privateUsageFile = fast ? null : path.join(__dirname, "../..", "sheep-pack-usage.json"),
} = {}) {
  let m = null;
  const fail = (msg, status = 409) => {
      throw Object.assign(Error(msg), { status });
    },
    g = () => m.engine.state,
    q = () => g().questions[g().round],
    p = (id) => g().players.find((x) => x.id === id),
    name = (id) => p(id)?.name || "",
    // Each round has a kind from the match plan: standard (typed or pick-a-list), split, room, black or double.
    kindOf = () => g().kinds?.[g().round] || (q().type === "choice" ? "split" : "standard"),
    roundName = () =>
      ({ split: "Split the Flock", room: "Who in the Room?", black: "Be the Sheep", double: "Double Round" })[kindOf()] ||
      (q().style === "pick" ? "Pick One" : ""),
    roundTag = () =>
      ({
        split: "SPLIT THE FLOCK · SHEEP CAN EARN CASH",
        room: "WHO IN THE ROOM? · SHEEP CAN EARN CASH",
        black: "BE THE SHEEP · STAND ALONE TO WIN",
        double: "DOUBLE ROUND · £100 EACH",
      })[kindOf()] || (q().style === "pick" ? "PICK ONE · MOST POPULAR PICK WINS" : ""),
    // Special rounds open with their own title card: a badge (assets/sheep/specials/<kind>.png when present) and the rules.
    SPECIAL_INTROS = {
      split: { title: "Split the Flock", mark: "⚡", rules: ["Rich gives you two or three fixed choices.", "The biggest group earns £50 each.", "Even the Sheep can earn this round."] },
      room: { title: "Who in the Room?", mark: "👀", rules: ["The answers are all of you. Pick a player.", "The most popular pick earns £50 each.", "Even the Sheep can earn this round."] },
      black: { title: "Be the Sheep", mark: "🖤", rules: ["This time you want to stand alone.", "Every lonely answer wins £50. The Sheep itself does not move to you.", "If the current Sheep stands alone, it hands the Sheep to the biggest group."] },
      double: { title: "Double Round", mark: "✖2", rules: ["The last round pays double: £100 each.", "A missed answer costs £50.", "Last chance to get rid of the Sheep."] },
    },
    roundOf = () => (g().target ? "ROUND " + (g().round + 1) + " · FIRST TO " + g().target : "ROUND " + (g().round + 1) + " / " + g().questions.length);
  // Random variant, avoiding the most recently used half of the set, remembered across matches.
  const recentLines = Object.create(null);
  const SPECIAL_AWARDS = ["Room favourite", "True Black Sheep", "Double trouble"];
  // Rich voices each award: a fixed line from the dialogue, then the prepared player names joined by "and".
  const AWARD_LINES = {
    "Flock favourite": "award-flock-favourite",
    "Round master": "award-round-master",
    "Sheep magnet": "award-sheep-magnet",
    "Woolly wanderer": "award-woolly-wanderer",
    "Top earner": "award-top-earner",
    "Safe pair of hooves": "award-safe-hooves",
    "Always ready": "award-always-ready",
    Daydreamer: "award-daydreamer",
    "Comeback kid": "award-comeback-kid",
    "Flock survivor": "award-flock-survivor",
    "Most liked": "award-most-liked",
    "Room favourite": "award-room-favourite",
    "True Black Sheep": "award-true-black-sheep",
    "Double trouble": "award-double-trouble",
  };
  const withAnd = (prefix, names) => [prefix, ...names.flatMap((n, k) => (k ? [fixed("awardAnd"), n] : [n]))];
  const REACTIONS = ["😂", "👏", "😬", "🐑"],
    LIKES = ["😂", "👏"];
  function varied(id) {
    const choices = D.lines.filter((x) => x.id === id || (x.id.startsWith(id + "-") && /^\d+$/.test(x.id.slice(id.length + 1))));
    if (!choices.length) return fixed(id);
    const used = (recentLines[id] ||= []),
      pool = choices.filter((c) => !used.includes(c.id)),
      pick = (pool.length ? pool : choices)[Math.floor(Math.random() * (pool.length || choices.length))];
    used.push(pick.id);
    while (used.length > Math.floor(choices.length / 2)) used.shift();
    if (m) m.lineCounts[id] = (m.lineCounts[id] || 0) + 1;
    return pick.text;
  }
  function scene(phase, text, next, kind = null, parts = null, policy = null) {
    let chosen = policy ? policy.chosen : parts ? chooseSequence(parts) : null;
    if (!policy) {
      const exact = chooseVoice(text, { slot: 1, fallback: [] });
      if (!chosen && exact?.bank) chosen = exact;
    }
    const cue = {
      id: ++m.cueSeq,
      text: chosen?.text || text,
      speak: m.settings.voice && !!chosen?.bank,
      kind,
      ...(chosen?.bank ? { ...chosen, ...(chosen.parts ? { preparedOnly: true } : {}) } : {}),
      preparedOnly: true,
    };
    m.cues = [cue];
    m.caption = cue.text;
    m.phase = phase;
    m.serial++;
    m.deadline = 0;
    m.after = next;
    const audioLead = phase === "roundtable" && m.settings.voice && chosen?.bank && !fast ? 1800 : 0,
      arrivalMin = phase === "roundtable" && m.settings.animations && !fast ? (m.buildMs ? m.buildMs + 1700 : 1500) + audioLead : 0;
    m.ackAfter = now() + arrivalMin;
    m.until =
      now() +
      (fast ? 1 : Math.max(1800, arrivalMin, chosen?.duration ? chosen.duration + 500 + audioLead : text.split(/\s+/).length * 420 + 1100));
    onChange();
  }
  function queueLive(text, priority = 20) {
    if (m?.settings.voice && typeof text === "string" && text.trim())
      try {
        prepareLive(text, 1, priority);
      } catch {}
  }
  function queueQuestion(index, priority = 15) {
    const question = g().questions[index];
    if (question) queueLive(question.prompt, priority);
  }
  function queueAnswer(id) {
    const answer = g().answers[id];
    if (answer) queueLive(answer, 25);
  }
  function fullAvailable() {
    return (
      !!privatePackFile &&
      (fs.existsSync(privatePackFile) ||
        (path.basename(privatePackFile) === "sheep-private-packs.json" &&
          fs.existsSync(path.join(path.dirname(privatePackFile), "sheep-extra-packs.json"))))
    );
  }
  function start(roster, config = {}) {
    if (m) fail("Match active");
    const ps = roster.filter((x) => x.contestant && x.online);
    if (ps.length < 3 || ps.length > 8) fail("Choose 3–8 contestants.", 400);
    const answerSeconds = [10, 15, 20, 30, 45, 60].includes(Number(config.answerSeconds)) ? Number(config.answerSeconds) : 20;
    const settings = {
      answerSeconds,
      voice: config.voice !== false,
      music: config.music !== false,
      sound: config.sound !== false,
      subtitles: true,
      animations: config.animations !== false,
      keepAwake: true,
      host: "system",
      autoAdvance: config.autoAdvance !== false,
      acceptUnlisted: config.acceptUnlisted !== false,
      howToOffer: config.howToOffer !== false,
      // "12" plays the fixed 12-round line-up; "race5"/"race7" end when someone without the Sheep reaches that many round wins.
      matchLength: ["race5", "race7"].includes(String(config.matchLength)) ? String(config.matchLength) : "12",
    };
    // Release build (20 Dec): with no pack named, play the private pack when it is installed.
    const pack = config.pack ?? (fullAvailable() ? "full" : "demo");
    if (!["demo", "full", "demo-full", "adult"].includes(pack)) fail("Choose a valid Sheep question pack.", 400);
    const target = { race5: 5, race7: 7 }[settings.matchLength] || 0,
      race = !!target;
    const privateDraw = pack === "adult" ? preparePrivateSheep(null, privateUsageFile ? privateUsageFile.replace(/\.json$/, "") + "-adult.json" : null, Math.random, { race, adult: true }) : pack === "full" ? preparePrivateSheep(privatePackFile, privateUsageFile, Math.random, { race }) : null;
    if (pack === "full" && !privateDraw) fail("The private Sheep pack is not installed. Choose Demo or install the private pack.", 400);
    const drawn = privateDraw || E.plan(demoPools(pack === "demo-full" ? shuffle : (a) => a.slice()), { race, rng: pack === "demo-full" ? Math.random : () => 0 }),
      questions = drawn.questions;
    const matchEngine = E.create(ps, questions, Math.random, null, { acceptUnlisted: settings.acceptUnlisted, kinds: drawn.kinds, target });
    if (privateDraw) privateDraw.commit();
    const family = !!privateDraw && !ps.some((p) => p.bot);
    settings.pack = pack;
    m = {
      id: randomBytes(12).toString("hex"),
      engine: matchEngine,
      contentMode: family ? "full" : "demo",
      recordMode: family ? "family" : "test",
      packLabel: privateDraw?.label || (race ? "Demo · first to " + target : "Demo · 12 rounds"),
      settings,
      phase: "loading",
      serial: 1,
      deadline: 0,
      until: now() + (fast ? 1 : settings.voice ? 12000 : 1800),
      loadingStarted: now(),
      cueSeq: 0,
      cues: [],
      caption: "",
      after: null,
      paused: false,
      remaining: 0,
      challenges: new Set(),
      reviewed: new Set(),
      revealed: 0,
      recorded: false,
      reviewNote: "",
      lineCounts: Object.create(null),
      howTo: null,
      reactions: Object.create(null),
      likes: Object.create(null),
      // Golden Fleece: one 10% roll per family match picks a round; it carries forward if that round pays no eligible human.
      fleeceRound: family && luckyRandom() < 0.1 ? Math.floor(luckyRandom() * Math.min(12, questions.length)) : -1,
    };
    if (settings.voice)
      try {
        prepareNames(ps.map((x) => ({ slot: 1, text: x.name })));
      } catch {}
    queueQuestion(0, 26);
    onChange();
  }
  // Short welcome, then the host decides whether Rich runs the How to Play briefing.
  function intro() {
    cancelNames();
    scene("intro", varied("welcome"), offerHowTo, "intro");
  }
  function offerHowTo() {
    if (!m.settings.howToOffer || !g().players.some((x) => !x.bot)) {
      roundIntro();
      return;
    }
    m.howTo = { choice: null, index: -1 };
    scene("howOffer", varied("howto-offer"), openHowToChoice);
  }
  function openHowToChoice() {
    m.phase = "howOffer";
    m.serial++;
    m.until = 0;
    m.after = null;
    m.deadline = now() + (fast ? 1 : 20000);
    onChange();
  }
  function answerHowTo(yes) {
    m.howTo.choice = yes === true ? "yes" : yes === false ? "no" : "timeout";
    m.deadline = 0;
    if (yes === true) scene("howTo", varied("howto-yes"), () => howToSlide(0));
    else scene("howTo", varied(yes === false ? "howto-no" : "howto-timeout"), roundIntro);
  }
  function howToSlide(i) {
    const pages = guidePages();
    if (i >= pages.length) {
      m.howTo.index = -1;
      scene("howTo", varied("howto-done"), roundIntro);
      return;
    }
    m.howTo.index = i;
    scene("howTo", fixed(pages[i].line), () => howToSlide(i + 1));
    if (!fast) {
      m.ackAfter = now() + 4000;
      m.until = Math.max(m.until, m.ackAfter);
    }
  }
  function roundIntro() {
    m.scoreStage = "none";
    m.challenges.clear();
    m.reviewed.clear();
    m.reviewNote = "";
    m.revealed = 0;
    scene(
      "roundIntro",
      varied(
        { split: "special", room: "room", black: "black", double: "double" }[kindOf()] ||
          (!g().target && g().questions.length > 1 && g().round === g().questions.length - 1 ? "final" : q().style === "pick" ? "pick" : "round"),
      ),
      () => scene("question", q().prompt, open, "roundIntro"),
    );
    if (SPECIAL_INTROS[kindOf()] && !fast) {
      m.ackAfter = now() + 6500;
      m.until = Math.max(m.until, m.ackAfter);
    }
  }
  function open() {
    m.phase = "answer";
    m.serial++;
    m.caption = "";
    m.cues = [];
    m.until = 0;
    m.deadline = now() + m.settings.answerSeconds * 1000;
    const a = q().answers;
    for (const x of g().players.filter((x) => x.bot)) {
      const i = Math.random() < 0.65 ? Math.floor(Math.random() * Math.min(2, a.length)) : Math.floor(Math.random() * a.length);
      m.engine.submit(x.id, a[i].label);
      queueAnswer(x.id);
    }
    queueQuestion(g().round + 1, 12);
    onChange();
    if (g().players.every((x) => Object.hasOwn(g().answers, x.id))) lock();
  }
  function lock() {
    const split = q().type === "choice",
      line = varied(split ? "splitHolding" : "holding"),
      chosen = chooseVoice(line, { slot: 1, fallback: split ? [] : ["locked", "locked-2", "locked-3"] });
    scene(
      "locked",
      chosen?.bank ? chosen.text : line,
      split
        ? () => {
            m.revealed = g().players.length;
            finishReveal();
          }
        : revealNext,
      null,
      null,
      { chosen: chosen?.bank ? chosen : null },
    );
    if (split && m.settings.animations && !fast) {
      m.ackAfter = now() + 4200;
      m.until = Math.max(m.until, m.ackAfter);
    }
  }
  // Suspense depends on publicly possible outcomes, never the concealed answer.
  function decisiveFinal(state, question, order, revealed) {
    if (revealed !== order.length - 1 || question.type === "choice") return false;
    const known = Object.fromEntries(order.slice(0, revealed).map((p) => [p.id, state.answers[p.id]])),
      last = order[revealed].id,
      ids = order.map((p) => p.id),
      options = [...new Set(question.answers.map((a) => a.label)), ...(state.acceptUnlisted ? ["\u0000own answer"] : [])];
    const signatures = new Set(
      options.map((a) => {
        const kind = state.kinds?.[state.round],
          r = E.resolve(ids, { ...known, [last]: a }, state.sheep, E.SPECIALS.includes(kind), () => 0.5, { mode: kind === "black" ? "black" : "normal", mult: kind === "double" ? 2 : 1 });
        return JSON.stringify([r.sheep, ids.filter((id) => r.awards[id] > 0)]);
      }),
    );
    return signatures.size > 1;
  }
  function revealNext() {
    if (m.revealed >= g().players.length) {
      finishReveal();
      return;
    }
    const order = revealOrder(g()),
      x = order[m.revealed],
      split = q().type === "choice",
      suspense = decisiveFinal(g(), q(), order, m.revealed);
    if (!m.settings.animations) {
      revealArrival();
      return;
    }
    const prefix = x.name + " says…",
      chosen = chooseSequence([x.name, "says"]) || chooseVoice(x.name + " says", { slot: 1, fallback: [] });
    m.walk = {
      playerIndex: g().players.findIndex((y) => y.id === x.id),
      duration: fast
        ? 1
        : suspense
          ? 8500
          : split
            ? Math.max(900, m.settings.voice && chosen?.bank ? (chosen.duration || 900) + 1000 : 900)
            : 2200,
      suspense,
      split,
    };
    m.phase = "sheepWalk";
    m.serial++;
    m.caption = prefix;
    m.cues = m.settings.voice && chosen?.bank ? [{ ...chosen, id: ++m.cueSeq, text: prefix, speak: true, preparedOnly: true }] : [];
    m.deadline = 0;
    m.until = now() + m.walk.duration;
    m.after = revealArrival;
    onChange();
  }
  function revealArrival() {
    m.walk = null;
    const order = revealOrder(g()),
      x = order[m.revealed],
      a = g().answers[x.id],
      newPen = !order.slice(0, m.revealed).some((y) => (g().answers[y.id] || null) === (a || null));
    m.buildMs = newPen && m.settings.animations && !(q().type === "choice" && q().answers.some((option) => option.label === a)) ? 1600 : 0;
    m.revealed++;
    if (!a) {
      scene("roundtable", x.name + (g().attempts[x.id] ? " has no valid answer." : " did not respond."), revealNext);
      return;
    }
    let chosen = chooseVoice(a, { slot: 1, fallback: [] });
    if (chosen?.bank) {
      scene("roundtable", a, revealNext, null, null, { chosen });
      return;
    }
    const own = !!g().unlisted?.[x.id],
      line = varied(own ? "unlisted" : "reaction"),
      fallback = chooseVoice(line, {
        slot: 1,
        fallback: own
          ? ["unlisted", "unlisted-2", "unlisted-3"]
          : ["reaction", "reaction-2", "reaction-3", "reaction-4", "reaction-5", "reaction-6", "reaction-7"],
      });
    scene("roundtable", fallback?.bank ? fallback.text : line, revealNext, null, null, { chosen: fallback?.bank ? fallback : null });
  }
  function finishReveal() {
    m.engine.reveal();
    const r = g().result,
      w = g().players.filter((x) => r.awards[x.id] > 0),
      singles = r.groups.filter((x) => x.players.length === 1).length,
      eligible = g()
        .players.filter((x) => x.id !== r.sheep)
        .sort((a, b) => b.cash - a.cash);
    const sheep = r.sheep
      ? (r.previous === r.sheep ? "The Sheep stays with " : "The Sheep goes to ") + name(r.sheep) + "."
      : varied("noSheep");
    const category = r.missed.length
      ? "missing"
      : r.sheep && r.sheep !== r.previous
        ? "transfer"
        : singles > 1
          ? "multiple"
          : r.groups.length === 1 && r.groups[0].players.length === g().players.length
            ? "unanimous"
            : r.groups.length > 1 && r.groups[0].players.length === r.groups[1].players.length
              ? "tie"
              : r.sheep && p(r.sheep).sheepRounds >= 3
                ? "stays"
                : g().round >= 6 && eligible.length > 1 && eligible[0].cash - eligible[1].cash <= 5000
                  ? "close"
                  : null;
    const joke = category ? varied(category) : "";
    const complete = () => {
      const eligible = w.filter((x) => !x.bot && luckyAvailable("sheep", m.id, x.id));
      if (m.recordMode === "family" && !m.goldenFleece && m.fleeceRound >= 0 && g().round >= m.fleeceRound && eligible.length) {
        const winner = eligible[Math.min(eligible.length - 1, Math.floor(luckyRandom() * eligible.length))];
        if (luckyGrant("sheep", m.id, winner.id)) {
          m.goldenFleece = true;
          m.luckyRevealPlayer = winner.id;
          const line = fixed("goldenFleecePrefix") + " " + winner.name + " " + fixed("goldenFleeceSuffix"),
            chosen =
              chooseSequence([fixed("goldenFleecePrefix"), winner.name, fixed("goldenFleeceSuffix")]) ||
              chooseVoice(fixed("goldenFleece"), { slot: 1, fallback: [] });
          scene("result", line, ready, null, null, { chosen: chosen?.bank ? chosen : null });
          if (!fast) {
            m.ackAfter = now() + 5500;
            m.until = Math.max(m.until, m.ackAfter);
          }
          return;
        }
      }
      ready();
    };
    m.scoreStage = "award";
    scene(
      "result",
      varied(w.length ? "winner" : "noCash"),
      () => {
        m.scoreStage = "totals";
        scene(
          "result",
          sheep,
          () => (joke ? scene("result", joke, complete) : complete()),
          null,
          r.sheep ? [fixed(r.previous === r.sheep ? "sheepStaysName" : "sheepName"), name(r.sheep)] : null,
        );
      },
      w.length ? "correct" : null,
    );
    if (!fast) {
      m.ackAfter = now() + (q().type === "choice" && m.settings.animations ? 3200 : 2600);
      m.until = Math.max(m.until, m.ackAfter);
    }
  }
  function ready() {
    m.luckyRevealPlayer = null;
    if (m.fixing) {
      m.phase = "ready";
      m.serial++;
      m.until = 0;
      m.deadline = 0;
      m.after = null;
      onChange();
      return;
    }
    m.phase = "ready";
    m.serial++;
    m.caption = "";
    m.cues = [];
    m.until = 0;
    m.deadline = m.settings.autoAdvance ? now() + 5000 : 0;
    m.after = null;
    onChange();
  }
  function matchAwards(players, specs, rng = Math.random) {
    const pool = specs.flatMap(([title, icon, metric, unit]) => {
      const value = Math.max(0, ...players.map(metric));
      if (!value) return [];
      const winners = players.filter((p) => metric(p) === value);
      return [
        { title, icon, value, unit, bonusPence: 2500, recipientIds: winners.map((p) => p.id), recipients: winners.map((p) => p.name) },
      ];
    });
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    // Up to two awards from this match's special rounds come first, so each line-up brings its own awards.
    const special = pool.filter((a) => SPECIAL_AWARDS.includes(a.title)).slice(0, 2);
    return [...special, ...pool.filter((a) => !special.includes(a))].slice(0, 3);
  }
  function getAwards() {
    if (m.matchAwards) return m.matchAwards;
    const f = g().final,
      played = g().round + (g().result ? 1 : 0);
    const specs = [
      ["Flock favourite", "🐑", (p) => p.majorityRounds, " majority rounds"],
      ["Round master", "★", (p) => p.roundWins, " wins"],
      ["Sheep magnet", "🧲", (p) => p.sheepTimes, " times becoming Sheep"],
      ["Woolly wanderer", "🌀", (p) => p.sheepRounds, " rounds as Sheep"],
      ["Top earner", "💷", (p) => Math.max(0, p.cash) / 100, " pounds"],
      ["Safe pair of hooves", "🛡", (p) => played - p.sheepRounds, " rounds without Sheep"],
      ["Always ready", "⚡", (p) => played - p.missedRounds, " responses"],
      ["Daydreamer", "💭", (p) => p.missedRounds, " missed rounds"],
      ["Comeback kid", "↗", (p) => (p.sheepTimes > 0 && p.rank !== null ? p.roundWins : 0), " wins after holding Sheep"],
      ["Flock survivor", "🍀", (p) => (p.sheepRounds > 0 && p.rank !== null ? p.sheepRounds : 0), " Sheep rounds survived"],
      ["Most liked", "❤", (p) => m.likes[p.id] || 0, " likes"],
      ["Room favourite", "👀", (p) => p.roomPicks || 0, " picks in Who in the Room?"],
      ["True Black Sheep", "🖤", (p) => p.blackWins || 0, " lonely wins"],
      ["Double trouble", "✖", (p) => p.doubleWins || 0, " Double Round wins"],
    ];
    return (m.matchAwards = matchAwards(f, specs));
  }
  const awardCash = (id) => (m.matchAwards || []).filter((a) => a.recipientIds.includes(id)).reduce((n, a) => n + a.bonusPence, 0);
  function record() {
    if (m.recorded) return;
    m.recorded = true;
    const f = g().final,
      awards = getAwards();
    onResult({
      awards,
      gameId: "sheep",
      matchId: m.id,
      contentMode: m.contentMode || "demo",
      recordMode: m.recordMode || "test",
      gloryEligible: m.recordMode === "family",
      packLabel: m.packLabel || "Demo",
      raceTarget: g().target || 0,
      roundKinds: g().kinds.slice(0, g().round + 1),
      winner: 0,
      winnerIds: f.filter((x) => x.rank === 1).map((x) => x.id),
      winningPlayers: f.filter((x) => x.rank === 1).map((x) => ({ id: x.id, name: x.name, bot: x.bot })),
      sheep: g().sheep ? { id: g().sheep, name: name(g().sheep), bot: !!p(g().sheep).bot } : null,
      players: f.map((x) => ({
        id: x.id,
        name: x.name,
        avatar: x.avatar,
        bot: x.bot,
        rank: x.rank,
        stats: {
          winningsPence: x.total + awards.filter((a) => a.recipientIds.includes(x.id)).length * 2500,
          awardBonusPence: awards.filter((a) => a.recipientIds.includes(x.id)).length * 2500,
          roundWins: x.roundWins,
          sheepTimes: x.sheepTimes,
          sheepRounds: x.sheepRounds,
          missedRounds: x.missedRounds,
          majorityRounds: x.majorityRounds,
          penaltyPence: x.penaltyPence,
          roundPence: x.cash + x.penaltyPence,
          podiumPence: x.bonus || 0,
          finalSheep: x.rank === null,
          likes: m.likes[x.id] || 0,
          roomPicks: x.roomPicks || 0,
          blackWins: x.blackWins || 0,
          doubleWins: x.doubleWins || 0,
          raceWin: !!g().target && x.rank === 1 && x.roundWins >= g().target,
        },
      })),
    });
  }
  function awardShow(i = 0) {
    const awards = getAwards();
    if (i >= awards.length) {
      record();
      m.phase = "done";
      m.serial++;
      m.caption = "";
      m.cues = [];
      m.until = 0;
      m.after = null;
      onChange();
      return;
    }
    m.awardIndex = i;
    const a = awards[i];
    const parts = withAnd(AWARD_LINES[a.title] ? fixed(AWARD_LINES[a.title]) : "The " + a.title + " award goes to", a.recipients);
    scene("awards", parts.join(" ") + ".", () => awardShow(i + 1), null, parts);
    if (!fast) {
      m.ackAfter = now() + 4200;
      m.until = Math.max(m.until, m.ackAfter);
    }
  }
  function advance() {
    if (m.phase === "ready") {
      m.fixing = false;
      m.engine.next();
      if (g().phase === "finish") {
        const top = g().final.filter((x) => x.rank === 1).map((x) => x.name),
          championParts = withAnd(fixed(top.length === 1 ? "champion" : "champions"), top),
          sheepParts = g().sheep ? [name(g().sheep), fixed("sheepFinish"), fixed("end")] : null;
        // Ask for any line the published voice bank is missing, so the finale and awards are spoken.
        for (const id of ["champion", "champions", "sheepFinish", "end", "endClean", "awardAnd"]) queueLive(fixed(id), 24);
        for (const id of Object.values(AWARD_LINES)) queueLive(fixed(id), 22);
        const champions = () =>
          scene(
            "finish",
            championParts.join(" ") + ".",
            () => scene("finish", sheepParts ? sheepParts.join(" ") : fixed("endClean"), () => awardShow(), null, sheepParts),
            "correct",
            championParts,
          );
        if (g().target && m.engine.raceWon()) scene("finish", fixed("raceWin"), champions);
        else champions();
      } else roundIntro();
    } else if (m.phase === "answer") lock();
    else if (m.phase === "howOffer" && !m.after) answerHowTo(false);
    else if (m.phase === "loading") intro();
    else if (m.after) {
      let f = m.after;
      m.after = null;
      m.until = 0;
      f();
    }
  }
  function tick() {
    if (!m || m.paused) return;
    if (m.phase === "loading") {
      const prep = nameProgress();
      if (now() >= m.until || (now() - m.loadingStarted >= 1500 && (!m.settings.voice || !prep || prep.ready + prep.failed >= prep.total)))
        intro();
      return;
    }
    if (m.phase === "answer" && now() >= m.deadline) {
      lock();
      return;
    }
    if (m.phase === "howOffer" && m.deadline && now() >= m.deadline) {
      answerHowTo(null);
      return;
    }
    if (m.phase === "ready" && m.settings.autoAdvance && m.deadline && now() >= m.deadline) {
      advance();
      return;
    }
    if (m.until && now() >= m.until && m.after) {
      let f = m.after;
      m.after = null;
      m.until = 0;
      f();
    }
  }
  function stop() {
    if (m) cancelNames();
    m = null;
  }
  function command(actor, c = {}, hasTV = false) {
    if (!m || c.matchId !== m.id) fail("Match changed");
    tick();
    if (c.type === "sheepReact") {
      const x = p(actor.id),
        v = c.value || {},
        target = revealOrder(g())[m.revealed - 1];
      if (actor.role === "tv" || !x || x.bot) fail("Contestants only", 403);
      if (m.paused || !["roundtable", "sheepWalk"].includes(m.phase) || !target || v.index !== m.revealed - 1) fail("Reactions closed");
      if (v.emoji !== null && !REACTIONS.includes(v.emoji)) fail("Unknown reaction", 400);
      const key = g().round + ":" + target.id,
        r = (m.reactions[key] ||= Object.create(null)),
        before = r[x.id] || null;
      if (v.emoji === null || v.emoji === before) delete r[x.id];
      else r[x.id] = v.emoji;
      // Your own reactions show on the TV but never count towards Most liked.
      if (x.id !== target.id) m.likes[target.id] = (m.likes[target.id] || 0) - Number(LIKES.includes(before)) + Number(LIKES.includes(r[x.id]));
      onChange();
      return;
    }
    if (c.serial !== m.serial) fail("Round changed");
    const host = actor.role === "host",
      tv = actor.role === "tv",
      x = p(actor.id);
    if (["return", "sheepAbort"].includes(c.type)) {
      if (!host) fail("Host only", 403);
      stop();
      onChange();
      return;
    }
    if (c.type === "finishEarly") {
      if (!host) fail("Host only", 403);
      if (m.phase === "done") return;
      cancelNames();
      m.engine.finishEarly();
      m.paused = false;
      m.after = null;
      m.until = 0;
      m.deadline = 0;
      m.phase = "done";
      m.serial++;
      m.caption = "Match ended early. Final results.";
      m.cues = [];
      record();
      onChange();
      return;
    }
    if (c.type === "sheepPause") {
      if (!host) fail("Host only", 403);
      if (m.paused) {
        if (m.deadline) m.deadline = now() + m.remaining;
        else if (m.until) {
          m.until = now() + m.remaining;
          if (m.ackRemaining != null) m.ackAfter = now() + m.ackRemaining;
        }
        m.paused = false;
      } else {
        m.remaining = Math.max(0, (m.deadline || m.until || now()) - now());
        m.ackRemaining = Math.max(0, (m.ackAfter || 0) - now());
        m.paused = true;
      }
      onChange();
      return;
    }
    if (m.paused) fail("Paused");
    if (c.type === "sheepAck") {
      if (!(tv || (host && !hasTV))) fail("Display only", 403);
      if (m.after && m.phase !== "loading" && m.phase !== "sheepWalk" && now() >= (m.ackAfter || 0)) {
        let f = m.after;
        m.after = null;
        m.until = 0;
        f();
      }
      return;
    }
    if (c.type === "sheepAdvance") {
      if (!host) fail("Host only", 403);
      advance();
      return;
    }
    if (c.type === "howTo") {
      if (!host) fail("Host only", 403);
      if (m.phase !== "howOffer" || m.howTo?.choice) fail("Not asking about How to Play.");
      m.after = null;
      answerHowTo(c.value === true);
      return;
    }
    if (c.type === "howToSkip") {
      if (!host) fail("Host only", 403);
      if (m.phase !== "howTo" || m.howTo?.index < 0) fail("Not showing How to Play.");
      m.howTo.index = -1;
      scene("howTo", varied("howto-done"), roundIntro);
      return;
    }
    // Host fixes the flocks after a round: open the panel (stops auto-advance), move one answer group into another, done.
    if (c.type === "sheepFix") {
      if (!host) fail("Host only", 403);
      if (!["result", "ready"].includes(m.phase) || !g().result) fail("Groups can be fixed after a round.");
      m.fixing = c.value !== false;
      if (m.phase === "ready") m.deadline = !m.fixing && m.settings.autoAdvance ? now() + 5000 : 0;
      m.serial++;
      onChange();
      return;
    }
    if (c.type === "sheepGroup") {
      if (!host) fail("Host only", 403);
      if (!["result", "ready"].includes(m.phase) || !g().result) fail("Groups can be fixed after a round.");
      const from = c.value?.from,
        to = c.value?.to,
        groups = g().result.groups.map((y) => y.answer);
      if (typeof from !== "string" || typeof to !== "string" || from === to || !groups.includes(from) || !groups.includes(to)) fail("Choose two different answers.", 400);
      const corrections = Object.fromEntries(g().players.filter((y) => g().answers[y.id] === from).map((y) => [y.id, to]));
      if (!m.engine.review({ corrections })) fail("That round can no longer be changed.");
      m.fixes = (m.fixes || 0) + 1;
      m.caption = "The host has grouped “" + from + "” with “" + to + "”.";
      m.cues = [];
      m.serial++;
      onChange();
      return;
    }
    if (c.type === "sheepSubmit") {
      if (tv || !x || x.bot) fail("Contestants only", 403);
      if (m.phase !== "answer" || now() >= m.deadline) fail("Answers closed");
      if (typeof c.value !== "string" || c.value.length > 100) fail("Invalid answer", 400);
      if (!m.engine.submit(x.id, c.value)) {
        onChange();
        fail("Answer not recognised. Try again.", 400);
      }
      queueAnswer(x.id);
      onChange();
      if (g().players.every((y) => Object.hasOwn(g().answers, y.id))) lock();
      return;
    }
    fail("Unknown action", 400);
  }
  const label = (x) => avatar.render(x) + " " + esc(x.name),
    logo =
      '<div class="sheep-logo"><img class="sheep-official-logo" src="assets/sheep/logo.png" alt="Don’t Be a Sheep!" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="sheep-logo-fallback" hidden>🐑<br>DON’T BE A SHEEP!</span></div>';
  function sheepCharacter(y) {
    const colour = cosmetics.catalogue.find((c) => c.id === avatar.colourId(y.avatar))?.colour || "#a78aef";
    return sheepSvg(colour, { id: y.id, bot: !!y.bot });
  }

  function reactionKey() {
    const y = revealOrder(g())[m.revealed - 1];
    return y ? g().round + ":" + y.id : null;
  }
  function reactionCounts() {
    const r = m.reactions[reactionKey()] || {},
      counts = REACTIONS.map((e) => [e, Object.values(r).filter((v) => v === e).length]).filter(([, n]) => n);
    return '<span class="sheep-reactions">' + counts.map(([e, n]) => e + " " + n).join(" · ") + "</span>";
  }
  function reactionButtons(x) {
    const mine = (m.reactions[reactionKey()] || {})[x.id] || null;
    return (
      '<div class="sheep-react" role="group" aria-label="React to this answer">' +
      REACTIONS.map(
        (e) =>
          '<button class="sheep-react-btn" aria-pressed="' +
          (mine === e) +
          '" onclick="lanSheepCommand(\'sheepReact\',{index:' +
          (m.revealed - 1) +
          ",emoji:'" +
          e +
          "'})\">" +
          e +
          "<small>" +
          REACTION_LABELS[e] +
          "</small></button>",
      ).join("") +
      "</div>"
    );
  }
  function howToMarkup(main, host) {
    const h = m.howTo || {},
      pages = guidePages(),
      clock = m.deadline ? Math.max(0, Math.ceil(((m.paused ? now() + m.remaining : m.deadline) - now()) / 1000)) : 0;
    if (main) {
      let body;
      if (m.phase === "howOffer")
        body =
          '<div class="eyebrow">HOW TO PLAY?</div><h1>Need the rules explained?</h1><p>The host decides on their phone.</p>' +
          (m.deadline ? '<p class="sheep-howto-clock">Deciding <strong data-clock>' + clock + "s</strong></p>" : "");
      else if (h.index >= 0) {
        const page = pages[h.index];
        body =
          '<div class="eyebrow">HOW TO PLAY · ' +
          (h.index + 1) +
          " / " +
          pages.length +
          "</div><h1>" +
          esc(page.title) +
          '</h1><div class="sheep-howto-visual">' +
          page.visual +
          "</div><p>" +
          esc(page.body) +
          '</p><div class="sheep-howto-dots">' +
          pages.map((_, i) => '<span class="' + (i === h.index ? "active" : "") + '"></span>').join("") +
          "</div>";
      } else body = '<div class="eyebrow">HOW TO PLAY</div><h1>' + (h.choice === "yes" ? "A short briefing" : "Straight to round 1") + "</h1>";
      return (
        '<div class="sheep-howto">' +
        body +
        '</div><p class="sheep-caption" aria-live="polite">' +
        (m.settings.subtitles ? esc(m.caption) : "") +
        "</p>"
      );
    }
    if (host && m.phase === "howOffer")
      return (
        '<div class="sheep-howto-phone"><h2>Does the room need How to Play?</h2><div class="sheep-big-btns"><button class="btn" onclick="lanSheepCommand(\'howTo\',true)">Yes</button><button class="btn secondary" onclick="lanSheepCommand(\'howTo\',false)">No</button></div><p class="muted">No answer in ' +
        clock +
        "s means no.</p></div>"
      );
    if (host && m.phase === "howTo" && h.index >= 0)
      return (
        '<div class="sheep-howto-phone"><h2>How to Play · ' +
        (h.index + 1) +
        " / " +
        pages.length +
        '</h2><div class="sheep-big-btns"><button class="btn" onclick="lanSheepCommand(\'sheepAdvance\')">Next</button><button class="btn secondary" onclick="lanSheepCommand(\'howToSkip\')">Skip guide</button></div></div>'
      );
    return "<p>" + (m.phase === "howOffer" ? "The host is deciding about How to Play. " : "") + "Watch the TV.</p>";
  }
  // Phone controller (any phone that is not the main screen): one full-height card per moment, no mirrored farm.
  const REACTION_LABELS = { "😂": "Funny", "👏": "Nice one", "😬": "Yikes", "🐑": "So sheep" };
  function phoneClock() {
    return Math.max(0, Math.ceil(((m.paused ? now() + m.remaining : m.deadline) - now()) / 1000));
  }
  function phoneBloobie(y, cls = "") {
    return '<div class="shp-bloobie' + (cls ? " " + cls : "") + '">' + (g().sheep === y.id ? sheepCharacter(y) : avatar.render(y)) + "</div>";
  }
  function phoneLocks(s, me) {
    return (
      '<div class="shp-locks" aria-label="Who has locked in">' +
      s.players
        .map((y) => {
          const done = Object.hasOwn(s.answers, y.id);
          return (
            '<span class="shp-lock' +
            (done ? " done" : "") +
            '" data-shp-locked="' +
            done +
            '">' +
            avatar.render(y) +
            (done ? '<i aria-hidden="true">✓</i>' : "") +
            "<small>" +
            esc(y.id === me?.id ? "You" : y.name) +
            "</small></span>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function phoneStats(x) {
    return (
      '<div class="shp-stats"><div><small>CASH</small><b>' +
      cash(x.cash) +
      "</b></div><div><small>ROUNDS WON</small><b>" +
      (x.roundWins || 0) +
      "</b></div><div><small>SHEEP</small><b>" +
      (x.sheepTimes || 0) +
      " " + SHEEP_ICON + "</b></div></div>"
    );
  }
  function phoneRich() {
    return m.settings.subtitles && m.caption
      ? '<div class="shp-rich"><span class="shp-rich-face" aria-hidden="true">🎩<img src="assets/sheep/presenter.png" alt="" onerror="this.remove()"></span><p><small>RICH</small>' +
          esc(m.caption) +
          "</p></div>"
      : "";
  }
  function phoneQuestion(eyebrow, extra = "") {
    return '<div class="shp-question"><small>' + esc(eyebrow) + "</small><h2>" + esc(q().prompt) + "</h2>" + extra + "</div>";
  }
  function phoneView(actor, x, host) {
    const s = g(),
      phase = m.phase,
      special = q().type === "choice",
      round = s.round + 1,
      total = s.questions.length,
      early = ["loading", "intro", "howOffer", "howTo"].includes(phase),
      done = ["finish", "awards", "done"].includes(phase);
    let kind = "wait",
      pill = early ? "GET READY" : done ? "FINAL" : "ROUND " + round,
      body = "";
    const wait = (head, sub, opts = {}) =>
      '<div class="shp-wait">' +
      (opts.top || "") +
      (x ? phoneBloobie(x, "big") : "") +
      "<h2>" +
      esc(head) +
      "</h2>" +
      (sub ? "<p>" + esc(sub) + "</p>" : "") +
      (opts.after || "") +
      "</div>" +
      (x && opts.stats !== false ? phoneStats(x) : "") +
      (opts.rich === false ? "" : phoneRich());
    if (phase === "howOffer" || phase === "howTo") {
      const h = m.howTo || {},
        pages = guidePages();
      if (host && phase === "howOffer") {
        kind = "howto";
        body =
          '<div class="shp-wait">' +
          (x ? phoneBloobie(x, "big") : "") +
          "<h2>Need the rules explained?</h2><p>Everyone's waiting on you. Rich will run through How to Play on the TV.</p></div>" +
          '<div class="shp-foot sheep-howto-phone"><div class="sheep-big-btns"><button class="btn secondary" onclick="lanSheepCommand(\'howTo\',false)">No, skip</button><button class="btn" onclick="lanSheepCommand(\'howTo\',true)">Yes, explain</button></div><p class="shp-note">No answer in <b data-clock>' +
          phoneClock() +
          "s</b> means no.</p></div>";
      } else if (host && phase === "howTo" && h.index >= 0) {
        kind = "howto";
        const page = pages[h.index];
        body =
          '<div class="shp-wait"><small class="shp-eyebrow">HOW TO PLAY · ' +
          (h.index + 1) +
          " / " +
          pages.length +
          "</small><h2>" +
          esc(page.title) +
          "</h2><p>" +
          esc(page.body) +
          '</p></div><div class="shp-foot sheep-howto-phone"><div class="sheep-big-btns"><button class="btn secondary" onclick="lanSheepCommand(\'howToSkip\')">Skip guide</button><button class="btn" onclick="lanSheepCommand(\'sheepAdvance\')">Next</button></div></div>';
      } else if (phase === "howTo" && h.index >= 0) {
        const page = pages[h.index];
        body = wait(page.title, page.body, { top: '<small class="shp-eyebrow">HOW TO PLAY · ' + (h.index + 1) + " / " + pages.length + "</small>", rich: false });
      } else body = wait(phase === "howOffer" ? "The host is deciding…" : "Straight to round 1", phase === "howOffer" ? "Do we need How to Play? The host chooses on their phone." : "Eyes on the TV.");
    } else if (phase === "loading") body = wait("Rounding up the flock…", "The game is loading on the TV.", { rich: false });
    else if (phase === "intro") body = wait("Welcome to the flock!", "Think like everyone else. Don't be the odd one out.");
    else if (phase === "roundIntro" || phase === "question")
      body =
        (phase === "question" ? phoneQuestion(roundName() ? roundName().toUpperCase() : "ROUND " + round + " · GET READY") : "") +
        wait(phase === "roundIntro" ? "Round " + round + (roundName() ? ": " + roundName() : "") : "Get ready to answer…", phase === "roundIntro" ? "Eyes on the TV. Your phone wakes up when it's your turn to answer." : "Answers open in a moment.", { rich: phase === "roundIntro" });
    else if (phase === "answer" && x && !Object.hasOwn(s.answers, x.id)) {
      kind = special ? "split" : "answer";
      const chips =
        '<div class="shp-chips"><span class="shp-chip time">⏳ <b data-clock>' +
        phoneClock() +
        's</b></span><span class="shp-chip gold">' +
        ({ split: "Biggest group earns £50 each", room: "Biggest group earns £50 each", black: "Stand alone to win £50", double: "Double money: £100 each" }[
          kindOf()
        ] || (special ? "Most popular pick wins" : "Most popular answer wins")) +
        "</span></div>";
      body = phoneQuestion(roundName() ? roundName().toUpperCase() : "THINK LIKE THE FLOCK", chips) + phoneLocks(s, x);
      if (special)
        body +=
          '<div class="shp-choices sheep-split-choices' +
          (q().answers.length > 4 ? " shp-many" : "") +
          '" style="--choice-count:' +
          q().answers.length +
          ";--choice-rows:" +
          Math.ceil(q().answers.length / 2) +
          '">' +
          q()
            .answers.map(
              (a, i) =>
                '<button class="shp-choice" data-sheep-choice="' +
                i +
                '" data-label="' +
                esc(a.label) +
                '" aria-pressed="false" onclick="lanSheepPick(this)">' +
                (a.playerId && p(a.playerId) ? '<span class="shp-choice-blob">' + avatar.render(p(a.playerId)) + "</span>" : "") +
                esc(a.label) +
                "</button>",
            )
            .join("") +
          '</div><div class="shp-foot"><button class="btn shp-lock-btn" id="lanSheepLock" disabled onclick="lanSheepLockPick()">Pick an answer</button></div>';
      else
        body +=
          '<form class="shp-form" onsubmit="event.preventDefault();lanSheepSubmit()"><input class="field" id="lanSheepAnswer" maxlength="100" autocomplete="off" placeholder="Your answer" aria-label="Your answer"><button class="btn shp-lock-btn" type="submit">🔒 Lock answer</button></form>' +
          (s.invalid[x.id] ? '<p class="shp-note bad">“' + esc(s.attempts[x.id] || "") + "” wasn't recognised. Try again.</p>" : "") +
          '<p class="shp-note">' +
          (kindOf() === "black"
            ? "Stand alone to win £50. No answer: −£25."
            : kindOf() === "double"
              ? "Double money! No answer: −£50."
              : s.acceptUnlisted
                ? "Any answer counts. No answer: −£25."
                : "No valid answer: −£25.") +
          "</p>";
    } else if (phase === "answer" || phase === "locked") {
      kind = "locked";
      pill = "LOCKED IN";
      const waiting = s.players.filter((y) => !Object.hasOwn(s.answers, y.id)).length,
        mine = x ? s.answers[x.id] : null;
      body =
        phoneQuestion("ROUND " + round) +
        (x
          ? '<div class="shp-card answer"><small>YOUR ANSWER</small><b>' + esc(mine || "No answer") + "</b></div>"
          : "") +
        '<p class="shp-status">' +
        (phase === "locked" ? "Answers are in. Rich is counting the flock…" : waiting ? "Waiting for " + waiting + " more…" : "Everyone's in!") +
        "</p>" +
        phoneLocks(s, x);
    } else if (phase === "sheepWalk") {
      const y = revealOrder(s)[m.revealed];
      body = wait(y.name + " is choosing a pen…", "Watch the TV to see who followed the herd.", { rich: false });
    } else if (phase === "roundtable") {
      kind = "react";
      pill = "REACT!";
      const y = revealOrder(s)[m.revealed - 1],
        answer = s.answers[y.id] || "No valid answer";
      body =
        '<small class="shp-eyebrow">ROUND ' +
        round +
        " · ROUND TABLE</small>" +
        '<div class="shp-card says">' +
        avatar.render(y) +
        "<small>" +
        esc(x && y.id === x.id ? "YOU SAID…" : y.name.toUpperCase() + " SAYS…") +
        "</small><b>" +
        esc(answer) +
        "</b></div>";
      if (x && !x.bot && !special) body += '<p class="shp-status">How do you feel about that answer?</p>' + reactionButtons(x);
      body += phoneRich();
    } else if (phase === "result" || phase === "ready") {
      kind = "result";
      const r = s.result,
        won = x && r.awards[x.id] > 0,
        missed = x && r.penalties[x.id] > 0,
        sheep = x && s.sheep === x.id,
        top = r.groups[0],
        winners = top && top.players.length >= 2 && top.players.length > (r.groups[1]?.players.length || 0);
      let burst = SHEEP_ICON,
        head,
        amount = "",
        text,
        cls = "";
      const others = winners && x ? top.players.filter((id) => id !== x.id).map(name) : [],
        list = (a) => (a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a.at(-1) : a[0] || "");
      if (!x) {
        head = "Round " + round + " complete";
        text = winners ? "“" + top.answer + "” was the most popular answer." : "No single most popular answer this time.";
      } else if (won && r.mode === "black") {
        burst = "🖤";
        head = "You stood alone!";
        amount = "+" + cash(r.awards[x.id]);
        text =
          "Nobody else said “" +
          (s.answers[x.id] || "") +
          "”." +
          (r.previous === x.id && r.sheep !== x.id ? " You've handed the Sheep to " + name(r.sheep) + "." : "");
      } else if (won) {
        head = "You're in the winning flock!";
        amount = "+" + cash(r.awards[x.id]);
        text = "“" + top.answer + "” was the most popular answer." + (others.length ? " " + list(others) + " earned it too." : "");
      } else if (sheep) {
        cls = "bad";
        head = "You hold the Sheep";
        const pass = s.target ? " You can't win while you hold it, so pass it on." : " Pass it on before round " + total + ", or you'll miss the podium.";
        text = missed
          ? "No answer costs " + cash(r.penalties[x.id]) + " and takes the Sheep." + pass
          : r.previous === x.id
            ? "Nobody else stood alone, so the Sheep stays with you." + pass
            : r.mode === "black"
              ? name(r.previous) + " stood alone and handed the Sheep to the biggest group. That's you." + pass
              : "“" + (s.answers[x.id] || "") + "” was the only lonely answer, so you take the Sheep" + (r.special ? "." : " and earn nothing this round.") + pass;
        if (missed) amount = "−" + cash(r.penalties[x.id]);
      } else if (missed) {
        cls = "bad";
        burst = "⏳";
        head = "No answer this time";
        amount = "−" + cash(r.penalties[x.id]);
        text = "A blank answer costs " + cash(r.penalties[x.id]) + ".";
      } else {
        burst = "🌾";
        head = "Not this time";
        text =
          r.mode === "black"
            ? "Somebody else gave the same answer, so it didn't stand alone."
            : winners
              ? "“" + top.answer + "” was the most popular answer."
              : "There was no single most popular answer this round.";
      }
      body =
        '<div class="shp-result ' +
        cls +
        '"><div class="shp-burst">' +
        burst +
        "</div><h2>" +
        esc(head) +
        "</h2>" +
        (amount ? '<div class="shp-cash' + (amount[0] === "−" ? " bad" : "") + '">' + amount + "</div>" : "") +
        "<p>" +
        esc(text) +
        "</p>" +
        (s.sheep && !sheep ? '<div class="shp-chips"><span class="shp-chip">' + SHEEP_ICON + " " + esc(name(s.sheep)) + " holds the Sheep</span></div>" : "") +
        (m.reviewNote ? '<p class="shp-note">' + esc(m.reviewNote) + "</p>" : "") +
        "</div>";
      if (phase === "ready")
        body +=
          '<p class="shp-status">' +
          (m.settings.autoAdvance ? (m.deadline ? "Next round in <b data-clock>" + phoneClock() + "s</b>" : "Next round coming up…") : "Waiting for the host…") +
          "</p>" +
          (host
            ? '<div class="shp-foot"><button class="btn sheep-next-round" onclick="lanSheepCommand(\'sheepAdvance\')" ' +
              (m.paused ? "disabled" : "") +
              ">" +
              ((round === total || m.engine.raceWon?.()) ? "Final results" : "Next round →") +
              "</button></div>"
            : "");
    } else if (phase === "awards") {
      const a = getAwards()[m.awardIndex];
      body = wait(a.title, a.recipients.join(" & ") + " · +" + cash(a.bonusPence) + " each", {
        top: '<small class="shp-eyebrow">AWARD ' + (m.awardIndex + 1) + " / " + getAwards().length + '</small><div class="shp-burst">' + esc(a.icon) + "</div>",
      });
    } else if (done) {
      kind = "final";
      const rows = s.final
          .map((f) => ({ ...f, sum: f.total + (phase === "done" ? awardCash(f.id) : 0) }))
          .sort((a, b) => (a.rank === null) - (b.rank === null) || b.sum - a.sum),
        me = x && rows.find((f) => f.id === x.id),
        mine = phase === "done" && x ? getAwards().filter((a) => a.recipients.includes(x.name)) : [];
      body =
        '<div class="shp-result">' +
        (x ? phoneBloobie(x, "big") : "") +
        "<h2>" +
        (me ? (me.rank === null ? "Final Sheep" : ["", "1st", "2nd", "3rd"][me.rank] ? ["", "1st", "2nd", "3rd"][me.rank] + " place" : me.rank + "th place") : "Final results") +
        "</h2>" +
        (me ? '<div class="shp-cash">' + cash(me.sum) + "</div>" : "") +
        (mine.length ? '<div class="shp-chips">' + mine.map((a) => '<span class="shp-chip gold">' + esc(a.icon + " " + a.title) + " +" + cash(a.bonusPence) + "</span>").join("") + "</div>" : "") +
        '</div><div class="shp-board">' +
        rows
          .map(
            (f) =>
              '<div class="' +
              (x && f.id === x.id ? "me" : "") +
              '"><i>' +
              (f.rank === null ? SHEEP_ICON : f.rank) +
              "</i><span>" +
              esc(f.name) +
              (x && f.id === x.id ? " (you)" : "") +
              "</span><em>" +
              cash(f.sum) +
              "</em></div>",
          )
          .join("") +
        "</div>";
    } else body = wait("Eyes on the TV", "");
    const dots =
      early || done || s.target
        ? ""
        : '<span class="shp-dots" aria-label="Round ' +
          round +
          " of " +
          total +
          '">' +
          s.questions.map((_, i) => '<i class="' + (i < s.round ? "past" : i === s.round ? "now" : "") + '"></i>').join("") +
          "</span>";
    if (host && m.fixing && ["result", "ready"].includes(phase) && s.result) {
      const groups = s.result.groups,
        options = (skip) =>
          groups
            .filter((y) => y.answer !== skip)
            .map((y) => '<option value="' + esc(y.answer) + '">' + esc(y.answer) + "</option>")
            .join("");
      kind = "fix";
      body =
        '<div class="shp-fix"><small class="shp-eyebrow">GROUP ANSWERS</small><h2>Do any of these mean the same thing?</h2><p>Move an answer into another group. Cash and the Sheep are worked out again.</p>' +
        groups
          .map(
            (y) =>
              '<div class="shp-fix-row"><span><b>' +
              esc(y.answer) +
              "</b><small>" +
              y.players.map((id) => esc(name(id))).join(", ") +
              '</small></span><select aria-label="Move ' +
              esc(y.answer) +
              ' into" onchange="if(this.value)lanSheepCommand(\'sheepGroup\',{from:this.dataset.from,to:this.value})" data-from="' +
              esc(y.answer) +
              '"><option value="">Move into…</option>' +
              options(y.answer) +
              "</select></div>",
          )
          .join("") +
        '<button class="btn" onclick="lanSheepCommand(\'sheepFix\',false)">Done</button></div>';
    }
    const strip =
      host && phase !== "done"
        ? '<div class="shp-host"><small>HOST CONTROLS</small><div><button class="chip" onclick="lanSheepCommand(\'sheepPause\')">' +
          (m.paused ? "▶ Resume" : "Ⅱ Pause") +
          '</button><button class="chip gold" ' +
          (m.paused ? "disabled" : "") +
          " onclick=\"lanSheepCommand('sheepAdvance')\">" +
          (phase === "answer" ? "Close answers" : phase === "ready" ? ((round === total || m.engine.raceWon?.()) ? "Final results" : "Next round") : "Continue ▶") +
          '</button>' +
          (["result", "ready"].includes(phase) && s.result && s.result.groups.length > 1 && !m.fixing
            ? '<button class="chip" ' + (m.paused ? "disabled" : "") + " onclick=\"lanSheepCommand('sheepFix',true)\">Group answers</button>"
            : "") +
          '<button class="chip" onclick="lanSheepAbort()">End game</button></div></div>'
        : "";
    return (
      '<div class="shp" data-shp="' +
      kind +
      '" data-shp-host="' +
      (host ? "yes" : "no") +
      '"><div class="shp-top"><span class="shp-round">' +
      (early ? "GET READY · " + (s.target ? "FIRST TO " + s.target : total + " ROUNDS") : done ? "MATCH COMPLETE" : roundOf()) +
      "</span>" +
      dots +
      '<span class="shp-pill' +
      (host ? " host" : "") +
      '">' +
      (host ? "HOST · " : "") +
      pill +
      "</span></div>" +
      '<div class="shp-body">' +
      body +
      "</div>" +
      strip +
      "</div>"
    );
  }
  function render(actor, hasTV) {
    const s = g(),
      x = p(actor.id),
      host = actor.role === "host",
      main = actor.role === "tv" || (host && !hasTV),
      phase = m.phase,
      done = ["finish", "done"].includes(phase),
      result = ["ready", "result"].includes(phase),
      special = q().type === "choice",
      round = s.round + 1,
      specialIntro = phase === "roundIntro" && SPECIAL_INTROS[kindOf()],
      personalPens = ["intro", "roundIntro", "question", "answer"].includes(phase) && !specialIntro,
      farmScene = result || personalPens || ["locked", "roundtable", "sheepWalk"].includes(phase);
    if (phase === "loading") return '<section class="sheep-live sheep-holding" data-sheep-phase="loading"><div class="survey-loading sheep-loading-content">' + logo.replace('class="sheep-logo"', 'class="sheep-holding-logo"') + '<div class="survey-loading-lights" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><h1 data-sheep-holding role="status">' + esc(D.loading[Math.floor((now() - m.loadingStarted) / 1800) % D.loading.length]) + '</h1>' + (host ? '<button class="btn secondary" onclick="lanSheepCommand(\'sheepAdvance\')" ' + (m.paused ? "disabled" : "") + '>Continue</button>' : "") + '</div></section>';
    let html =
      '<section class="sheep-live' +
      (main && farmScene ? " sheep-farm-stage" : "") +
      (actor.role === "tv" && farmScene ? " sheep-tv-integrated" : "") +
      '" data-sheep-phase="' +
      phase +
      '" data-sheep-wait="' +
      (!m.settings.autoAdvance ? "yes" : "no") +
      '"><div class="eyebrow">DON’T BE A SHEEP! · ' +
      (["loading", "intro", "howOffer", "howTo"].includes(phase) ? "GET READY" : roundOf()) +
      " · " +
      esc(m.packLabel || "Demo") +
      "</div>";
    const form = () =>
      "<h2>" +
      esc(q().prompt) +
      "</h2><p data-clock>" +
      Math.max(0, Math.ceil((m.paused ? m.remaining : m.deadline - now()) / 1000)) +
      "s</p>" +
      (special
        ? '<div class="sheep-split-choices" style="--choice-count:' +
          q().answers.length +
          '">' +
          q()
            .answers.map(
              (a, i) =>
                '<button class="btn secondary" data-sheep-choice="' + i + '" onclick="lanSheepChoice(this)">' + esc(a.label) + "</button>",
            )
            .join("") +
          "</div>"
        : '<form onsubmit="event.preventDefault();lanSheepSubmit()"><input class="field" id="lanSheepAnswer" maxlength="100" autocomplete="off" placeholder="Your answer"><button class="btn" type="submit">Lock answer</button></form><p class="small muted">' + (s.acceptUnlisted ? "Any answer counts, even one that is not on Rich's list. No answer: −£25." : "No valid answer: −£25. Retry an unrecognised answer.") + "</p>");
    if (!main) html += phoneView(actor, x, host);
    else if (["howOffer", "howTo"].includes(phase)) html += howToMarkup(main, host);
    else if (phase === "awards") {
      const a = getAwards()[m.awardIndex];
      html +=
        '<div class="sheep-award-stage"><div class="eyebrow">END OF GAME · AWARD ' +
        (m.awardIndex + 1) +
        " / " +
        getAwards().length +
        '</div><span class="sheep-award-icon">' +
        esc(a.icon) +
        "</span><h1>" +
        esc(a.title) +
        "</h1><h2>" +
        esc(a.recipients.join(" & ")) +
        '</h2><div class="sheep-award-recipients">' +
        (a.recipientIds || [])
          .map((id) => g().players.find((p) => p.id === id))
          .filter(Boolean)
          .map((y) => "<div>" + avatar.render(y) + "<strong>" + esc(y.name) + "</strong></div>")
          .join("") +
        '</div><div class="sheep-award-cash">+' +
        cash(a.bonusPence) +
        " each</div><p>" +
        esc(a.value + a.unit) +
        "</p></div>";
    } else if (phase === "loading")
      html += logo + "<h2 data-sheep-holding>" + esc(D.loading[Math.floor((now() - m.loadingStarted) / 1800) % D.loading.length]) + "</h2>";
    else if (main && specialIntro) {
      html +=
        '<div class="sheep-special-intro" data-special="' +
        kindOf() +
        '"><div class="sheep-special-badge"><img src="assets/sheep/specials/' +
        kindOf() +
        '.png" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>' +
        (kindOf() === "black" ? sheepSvg("#42404a", { label: "Black Sheep" }) : esc(specialIntro.mark)) +
        '</span></div><div class="sheep-special-copy"><small>SPECIAL ROUND · ROUND ' +
        round +
        "</small><h1>" +
        esc(specialIntro.title) +
        "</h1><ul>" +
        specialIntro.rules.map((r) => "<li>" + esc(r) + "</li>").join("") +
        "</ul></div></div>";
      if (m.settings.subtitles && m.caption) html += '<p class="sheep-caption" aria-live="polite">' + esc(m.caption) + "</p>";
    } else if (main) {
      html +=
        "<h1>" +
        esc(phase === "intro" ? "Welcome to the flock!" : phase === "roundIntro" ? "Round " + round : done ? "Final results" : q().prompt) +
        "</h1>";
      if (roundTag() && !done) html += '<p class="sheep-special">' + roundTag() + "</p>";
      if (phase === "answer")
        html +=
          '<h2 class="sheep-answer-clock" data-clock>' +
          Math.max(0, Math.ceil((m.paused ? m.remaining : m.deadline - now()) / 1000)) +
          "s</h2>";
      if (phase === "sheepWalk") {
        const y = revealOrder(s)[m.revealed];
        html += '<h2 class="sheep-current-answer">' + esc(y.name) + " is choosing a pen…</h2>";
      }
      if (phase === "roundtable" && actor.role !== "tv") {
        const y = revealOrder(s)[m.revealed - 1];
        html += '<h2 class="sheep-current-answer">' + esc(y.name) + " says… " + esc(s.answers[y.id] || "No valid answer") + "</h2>";
      } else if (farmScene && phase !== "sheepWalk") html += '<h2 class="sheep-current-answer sheep-slot-empty" aria-hidden="true"></h2>';
      if (farmScene) {
        html += renderPens(s, {
          revealed: m.revealed,
          result: result ? s.result : null,
          animate: m.settings.animations,
          preview: personalPens,
          answering: phase === "answer",
          choices: special && !personalPens ? q().answers.map((a) => a.label) : [],
          splitLineup: special && !personalPens && !result,
          scoreStage: result ? m.scoreStage || "totals" : personalPens ? "totals" : "none",
          avatar: (y) => (s.sheep === y.id ? sheepCharacter(y) : avatar.render(y)),
          formatCash: cash,
        });
      } else
        html +=
          '<div class="sheep-players">' +
          s.players
            .map((y, i) => {
              const final = done ? s.final.find((f) => f.id === y.id) : null,
                shown = result || (phase === "roundtable" && i < m.revealed),
                delta = result ? s.result.awards[y.id] - s.result.penalties[y.id] : null;
              return (
                '<div class="sheep-person">' +
                (s.sheep === y.id ? sheepCharacter(y) + " " + esc(y.name) : label(y)) +
                (done
                  ? "<small>" + (final.rank === null ? "Final Sheep" : "Place " + final.rank) + "</small>"
                  : shown
                    ? "<small>" + esc(s.answers[y.id] || (s.attempts[y.id] ? "No valid answer" : "No response")) + "</small>"
                    : phase === "answer"
                      ? "<small>" + (Object.hasOwn(s.answers, y.id) ? "✓ Locked" : "Waiting") + "</small>"
                      : "") +
                "<b>" +
                cash(done ? final.total + (phase === "done" ? awardCash(y.id) : 0) : y.cash) +
                (delta !== null ? " · " + (delta > 0 ? "+" : "") + cash(delta) : "") +
                "</b></div>"
              );
            })
            .join("") +
          "</div>";
      if (result && actor.role !== "tv")
        html +=
          '<p class="sheep-special sheep-result-slot">' +
          (s.sheep ? SHEEP_ICON + " " + esc(name(s.sheep)) + " holds the Sheep" : "No Sheep yet") +
          (m.reviewNote ? " · " + esc(m.reviewNote) : "") +
          "</p>";
      else if (farmScene) html += '<p class="sheep-special sheep-result-slot sheep-slot-empty" aria-hidden="true"></p>';
      let caption = m.caption;
      if (actor.role === "tv" && phase === "roundtable") {
        const y = revealOrder(s)[m.revealed - 1],
          a = s.answers[y.id];
        if (a) {
          const full = y.name + " says… " + a,
            normal = (t) =>
              String(t || "")
                .replace(/[. …]+$/g, "")
                .replace(/\s+/g, " ")
                .toLowerCase();
          caption = full;
          if (m.cues[0]?.speak && m.caption && ![normal(a), normal(y.name + " says " + a)].includes(normal(m.caption)))
            caption += " · " + m.caption;
        }
      }
      // On the TV, Rich's portrait sits inside the subtitle bar so it is always centred on it.
      if (farmScene || (m.settings.subtitles && caption))
        html +=
          '<p class="sheep-caption" aria-live="polite">' +
          (m.settings.subtitles ? esc(caption) : "") +
          (phase === "roundtable" && !special ? reactionCounts() : "") +
          (actor.role === "tv" && farmScene
            ? '<span class="sheep-commentary-host" aria-label="Rich"><img src="assets/sheep/presenter.png" alt="Rich" onerror="this.hidden=true"></span>'
            : "") +
          "</p>";
    }
    if (host) {
      if (phase === "answer" && main && x && !Object.hasOwn(s.answers, x.id)) html += form();
      if (phase === "ready" && main)
        html +=
          '<button class="btn sheep-next-round" onclick="lanSheepCommand(\'sheepAdvance\')" ' +
          (m.paused ? "disabled" : "") +
          ">" +
          (round === s.questions.length ? "Final results" : "Next round →") +
          "</button>";
      html +=
        '<div class="sheep-actions">' +
        (phase === "done"
          ? '<button class="btn" onclick="lanSheepCommand(\'return\')">Return to lobby</button>'
          : '<button class="chip" onclick="lanSheepCommand(\'sheepPause\')">' +
            (m.paused ? "Resume" : "Pause") +
            '</button><button class="btn secondary" ' +
            (m.paused ? "disabled" : "") +
            " onclick=\"lanSheepCommand('sheepAdvance')\">" +
            (phase === "ready"
              ? round === s.questions.length
                ? "Final results"
                : "Next round"
              : phase === "answer"
                ? "Close answers"
                : "Continue / skip") +
            '</button><button class="chip" onclick="lanSheepAbort()">End game</button>') +
        "</div>";
    }
    if (m.reviewNote && result && !main) html += "<p>" + esc(m.reviewNote) + "</p>";
    return html + "</section>";
  }
  function view(actor, hasTV) {
    if (!m) return null;
    const s = g(),
      x = p(actor.id),
      main = actor.role === "tv" || (actor.role === "host" && !hasTV);
    return {
      luckyRevealPlayer: m.luckyRevealPlayer || null,
      personalCash: x?.cash || 0,
      id: m.id,
      gameId: "sheep",
      split: q().type === "choice",
      phase: m.phase,
      serial: m.serial,
      round: s.round,
      buildMs: m.phase === "roundtable" ? m.buildMs || 0 : 0,
      walk: m.phase === "sheepWalk" ? { ...m.walk, remaining: m.paused ? m.remaining : Math.max(0, m.until - now()) } : null,
      done: m.phase === "done",
      waitingForHost: m.phase === "ready" && !m.paused && !m.settings.autoAdvance,
      paused: m.paused,
      settings: m.settings,
      mainScreen: main,
      deadline: m.deadline,
      loadingStarted: m.loadingStarted,
      playerIndex: s.players.findIndex((y) => y.id === actor.id),
      actionWindow:
        m.phase === "answer" && x && !x.bot && !Object.hasOwn(s.answers, x.id)
          ? m.id + ":" + s.round
          : m.phase === "howOffer" && actor.role === "host"
            ? m.id + ":howto"
            : null,
      cues: main ? m.cues : [],
      cueSeq: m.cueSeq,
      choices: m.phase === "answer" && x && q().type === "choice" ? q().answers.map((a) => a.label) : [],
      html: render(actor, hasTV),
    };
  }
  function checkpoint() {
    if (!m || !["answer", "ready", "done"].includes(m.phase) || m.after) return null;
    const { engine, after, challenges, reviewed, ...rest } = m;
    return JSON.parse(
      JSON.stringify({
        ...rest,
        engine: engine.checkpoint(),
        challenges: [...challenges],
        reviewed: [...reviewed],
        deadline: m.deadline ? Math.max(1, m.deadline - now()) : 0,
        until: 0,
        cues: [],
      }),
    );
  }
  function restore(d) {
    if (!d || !["answer", "ready", "done"].includes(d.phase) || !d.engine?.state) throw Error("Unsafe Sheep checkpoint");
    const s = d.engine.state;
    m = {
      ...d,
      engine: E.create(s.players, s.questions, Math.random, d.engine),
      after: null,
      challenges: new Set(),
      reviewed: new Set(),
      deadline: d.deadline ? now() + d.deadline : 0,
      until: 0,
      cues: [],
    };
    if (m.phase === "answer") {
      for (const x of g().players) queueAnswer(x.id);
      queueQuestion(g().round + 1, 12);
    }
  }
  return {
    active: () => !!m,
    start,
    tick,
    command,
    view,
    stop,
    checkpoint,
    restore,
    packSummary: () => ({ fullAvailable: fullAvailable(), adultAvailable: true }),
    voiceContent: () => sheepVoiceContent([...(loadPrivateSheep(privatePackFile)?.all || demoQuestions()), ...adultSheep().all]),
    testState: () => (m ? { phase: m.phase, serial: m.serial, engine: g(), deadline: m.deadline } : null),
  };
}
module.exports = { createSheepLan, demo };
