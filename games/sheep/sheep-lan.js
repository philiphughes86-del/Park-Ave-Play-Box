"use strict";
const E = require("./sheep-engine");
const { renderPens, revealOrder, guidePages } = require("./sheep-shared");
const { preparePrivateSheep, loadPrivateSheep, sheepVoiceContent } = require("./sheep-content");
const path = require("node:path"),
  fs = require("node:fs");
require("./sheep-questions");
const demo = globalThis.SheepQuestions;
const demoQuestions = () => [...demo.filter((q) => q.type === "open"), ...globalThis.SheepDemoContext];
const D = require("../../dialogue/sheep"),
  avatar = require("../../avatars/legacy-bridge"),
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
    name = (id) => p(id)?.name || "";
  // Random variant, avoiding the most recently used half of the set, remembered across matches.
  const recentLines = Object.create(null);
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
    };
    const pack = config.pack ?? "demo";
    if (!["demo", "full", "demo-full"].includes(pack)) fail("Choose a valid Sheep question pack.", 400);
    const privateDraw = pack === "full" ? preparePrivateSheep(privatePackFile, privateUsageFile) : null;
    if (pack === "full" && !privateDraw) fail("The private Sheep pack is not installed. Choose Demo or install the private pack.", 400);
    const questions = privateDraw ? privateDraw.questions : E.schedule(demoQuestions(), pack === "demo-full" ? shuffle : (a) => a.slice());
    const matchEngine = E.create(ps, questions, Math.random, null, { acceptUnlisted: settings.acceptUnlisted });
    if (privateDraw) privateDraw.commit();
    const family = !!privateDraw && !ps.some((p) => p.bot);
    settings.pack = pack;
    m = {
      id: randomBytes(12).toString("hex"),
      engine: matchEngine,
      contentMode: family ? "full" : "demo",
      recordMode: family ? "family" : "test",
      packLabel: privateDraw?.label || "Demo · 10 rounds",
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
      fleeceRound: family && luckyRandom() < 0.1 ? Math.floor(luckyRandom() * questions.length) : -1,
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
      varied(q().type === "choice" ? "special" : g().questions.length > 1 && g().round === g().questions.length - 1 ? "final" : "round"),
      () => scene("question", q().prompt, open, "roundIntro"),
    );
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
        const r = E.resolve(ids, { ...known, [last]: a }, state.sheep, false, () => 0.5);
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
    return pool.slice(0, 3);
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
    scene("awards", a.title + " goes to " + a.recipients.join(" and ") + ".", () => awardShow(i + 1));
    if (!fast) {
      m.ackAfter = now() + 4200;
      m.until = Math.max(m.until, m.ackAfter);
    }
  }
  function advance() {
    if (m.phase === "ready") {
      m.engine.next();
      if (g().phase === "finish") {
        scene(
          "finish",
          fixed(g().final.filter((x) => x.rank === 1).length === 1 ? "champion" : "champions") +
            " " +
            g()
              .final.filter((x) => x.rank === 1)
              .map((x) => x.name)
              .join(" and ") +
            ".",
          () =>
            scene("finish", g().sheep ? name(g().sheep) + " finishes with the Sheep. " + fixed("end") : fixed("endClean"), () =>
              awardShow(),
            ),
          "correct",
        );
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
    const colour = cosmetics.catalogue.find((c) => c.id === avatar.colourId(y.avatar))?.colour || "#a78aef",
      id = esc(y.id),
      bot = y.bot
        ? '<text x="50" y="68" font-family="sans-serif" font-size="11" font-weight="900" text-anchor="middle" fill="white" stroke="#342c40" stroke-width=".7" paint-order="stroke">BOT</text>'
        : "";
    return (
      '<svg class="sheep-character" data-sheep-character="' +
      id +
      '" data-bloobie-player="' +
      id +
      '" viewBox="0 0 100 100" width="1em" height="1em" role="img" aria-label="Coloured Sheep"><ellipse cx="50" cy="87" rx="34" ry="6" fill="#19291e" opacity=".28"/><g stroke="#34303f" stroke-width="3" stroke-linejoin="round"><path d="M25 67v15q5 8 11 0V68M64 68v14q6 8 11 0V67" fill="#46404c"/><path d="M20 32Q9 27 11 44Q8 55 17 61Q12 74 28 77Q36 89 50 80Q65 89 75 76Q92 76 85 60Q98 47 87 38Q91 24 75 22Q64 10 51 19Q38 10 27 23Q15 20 20 32Z" fill="' +
      colour +
      '"/><path d="M31 29q-15-13-21 1q5 13 22 10M69 29q15-13 21 1q-5 13-22 10" fill="#514655"/><ellipse cx="50" cy="38" rx="22" ry="25" fill="#3d3546"/><path d="M29 23Q27 11 40 11Q49 3 56 12Q68 8 72 21Q73 30 61 30Q53 36 47 29Q36 35 29 23Z" fill="' +
      colour +
      '"/><ellipse cx="42" cy="37" rx="5" ry="7" fill="#fff6eb" stroke="none"/><ellipse cx="58" cy="37" rx="5" ry="7" fill="#fff6eb" stroke="none"/><circle cx="43" cy="39" r="2.8" fill="#27232e" stroke="none"/><circle cx="57" cy="39" r="2.8" fill="#27232e" stroke="none"/><path d="M44 51Q50 56 56 51" fill="none" stroke="#e4a9bb" stroke-width="2" stroke-linecap="round"/></g><path d="M20 50q4-8 12-6M70 63q8-4 9-12M34 72q7 5 13 0" fill="none" stroke="#fff" stroke-width="2.5" opacity=".3" stroke-linecap="round"/>' +
      bot +
      "</svg>"
    );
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
          "</button>",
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
      personalPens = ["intro", "roundIntro", "question", "answer"].includes(phase),
      farmScene = result || personalPens || ["locked", "roundtable", "sheepWalk"].includes(phase);
    let html =
      '<section class="sheep-live' +
      (main && farmScene ? " sheep-farm-stage" : "") +
      (actor.role === "tv" && farmScene ? " sheep-tv-integrated" : "") +
      '" data-sheep-phase="' +
      phase +
      '" data-sheep-wait="' +
      (!m.settings.autoAdvance ? "yes" : "no") +
      '"><div class="eyebrow">DON’T BE A SHEEP! · ' +
      (["loading", "intro", "howOffer", "howTo"].includes(phase) ? "GET READY" : "ROUND " + round + " / " + s.questions.length) +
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
    if (["howOffer", "howTo"].includes(phase)) html += howToMarkup(main, host);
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
        '</h2><div class="sheep-award-cash">+' +
        cash(a.bonusPence) +
        " each</div><p>" +
        esc(a.value + a.unit) +
        "</p></div>";
    } else if (phase === "loading")
      html += logo + "<h2 data-sheep-holding>" + esc(D.loading[Math.floor((now() - m.loadingStarted) / 1800) % D.loading.length]) + "</h2>";
    else if (main) {
      html +=
        "<h1>" +
        esc(phase === "intro" ? "Welcome to the flock!" : phase === "roundIntro" ? "Round " + round : done ? "Final results" : q().prompt) +
        "</h1>";
      if (special && !done) html += '<p class="sheep-special">SPLIT THE FLOCK · SHEEP CAN EARN CASH</p>';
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
                label(y) +
                (s.sheep === y.id ? " 🐑" : "") +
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
          (s.sheep ? "🐑 " + esc(name(s.sheep)) + " holds the Sheep" : "No Sheep yet") +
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
      if (farmScene || (m.settings.subtitles && caption))
        html +=
          '<p class="sheep-caption" aria-live="polite">' +
          (m.settings.subtitles ? esc(caption) : "") +
          (phase === "roundtable" && !special ? reactionCounts() : "") +
          "</p>";
      if (actor.role === "tv" && farmScene)
        html +=
          '<div class="sheep-commentary-host" aria-label="Rich"><span aria-hidden="true">R</span><img src="assets/sheep/presenter.png" alt="Rich" onerror="this.hidden=true"></div>';
    } else {
      html += "<h2>" + (x ? (s.sheep === x.id ? sheepCharacter(x) + " " + esc(x.name) : label(x)) : "Party host") + "</h2>";
      if (x) html += "<p>" + cash(x.cash) + "</p>";
      if (phase === "answer" && x && !Object.hasOwn(s.answers, x.id)) html += form();
      else if (phase === "answer" && x) html += "<p>✓ Answer locked. Watch the TV.</p>";
      else if (phase === "sheepWalk") html += "<p>" + esc(revealOrder(s)[m.revealed].name) + " is choosing a pen… Watch the TV.</p>";
      else if (phase === "roundtable") {
        const y = revealOrder(s)[m.revealed - 1];
        html += "<p>" + esc(y.name) + " says… <strong>" + esc(s.answers[y.id] || "No valid answer") + "</strong></p>";
        if (x && !x.bot && !special) html += reactionButtons(x);
      } else if (phase === "ready")
        html +=
          "<p>Round complete. " +
          (m.settings.autoAdvance ? "Next round automatically." : "Waiting for the host.") +
          "</p>" +
          (m.deadline
            ? "<p data-clock>" + Math.max(0, Math.ceil(((m.paused ? now() + m.remaining : m.deadline) - now()) / 1000)) + "s</p>"
            : "");
      else html += "<p>Watch the TV.</p>";
    }
    if (host) {
      if (phase === "answer" && main && x && !Object.hasOwn(s.answers, x.id)) html += form();
      if (phase === "ready")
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
    packSummary: () => ({
      fullAvailable:
        !!privatePackFile &&
        (fs.existsSync(privatePackFile) ||
          (path.basename(privatePackFile) === "sheep-private-packs.json" &&
            fs.existsSync(path.join(path.dirname(privatePackFile), "sheep-extra-packs.json")))),
    }),
    voiceContent: () => sheepVoiceContent(loadPrivateSheep(privatePackFile)?.all || demoQuestions()),
    testState: () => (m ? { phase: m.phase, serial: m.serial, engine: g(), deadline: m.deadline } : null),
  };
}
module.exports = { createSheepLan, demo };
