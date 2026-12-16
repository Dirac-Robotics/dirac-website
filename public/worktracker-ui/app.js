"use strict";
const paths = {
  tree: "M5 3v13a2 2 0 0 0 2 2h3 M5 8h5 M11 5h8v6h-8z M11 15h8v6h-8z",
  book: "M3 4c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2z M12 6v14",
  home: "M4 10l8-6 8 6v10H4z M9 20v-7h6v7",
  right: "m9 5 7 7-7 7",
  down: "m6 9 6 6 6-6",
  plus: "M12 5v14 M5 12h14",
  calendar: "M4 6h16v15H4z M8 3v5 M16 3v5 M4 11h16",
  flag: "M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0",
  arrow: "M6 18 18 6 M7 6h11v11",
  users:
    "M16 20v-2a5 5 0 0 0-10 0v2 M15 5a4 4 0 0 1 0 8 M19 15a4 4 0 0 1 2 4 M14 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  filter:
    "M3 7h8m4 0h6 M3 17h3m4 0h11 M15 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  search: "M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  expand: "m8 8 4-4 4 4 M8 16l4 4 4-4",
  folder: "M3 6h7l2 2h9v11H3z",
  done: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M7.8 12l2.8 2.8 5.6-5.6",
  circle: "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  half: "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 4v16",
  close: "M6 6l12 12 M18 6 6 18",
  swap: "m8 9 4-4 4 4 M8 15l4 4 4-4",
  file: "M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8 M8 16h5",
  edit: "m4 16 12-12 4 4L8 20l-5 1z M14 6l4 4",
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a8 8 0 0 1 16 0v2",
  layers: "m3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  link: "m10 14 4-4 M8 15l-1 1a3 3 0 0 1-4-4l5-5a3 3 0 0 1 4 0 M16 9l1-1a3 3 0 1 1 4 4l-5 5a3 3 0 0 1-4 0",
  check: "m4 12 5 5L20 6",
};
Object.assign(paths, {
  minus: "M5 12h14",
  fit: "M9 3H3v6 M15 3h6v6 M3 15v6h6 M21 15v6h-6",
  hand: "M8 12V7a1.5 1.5 0 0 1 3 0v4-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7c0 5-3 7-7 7-3 0-5-2-7-5l-3-4c-1-2 1-4 3-2l2 2",
  review:
    "M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6z M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  blocked: "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M7 17 17 7",
  copy: "M8 8h12v13H8z M16 8V3H3v13h5",
});
const ic = (name, cls = "") =>
  '<svg aria-hidden="true" class="icon ' +
  cls +
  '" viewBox="0 0 24 24"><path d="' +
  paths[name] +
  '"/></svg>';
const E = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let people = [],
  revision = 0,
  saving = false;
let db = { goals: [], projects: [], tasks: [], entries: [] };
const stages = ["Planned", "In progress", "In review", "Done", "Blocked"],
  verdicts = ["Reading", "Useful", "Rejected", "Inconclusive"];
let switchingSpace = false;
function statePath(space = st.space) {
  return space === "personal" ? "personal/state" : "state";
}
async function switchSpace(space) {
  if (space === st.space) return true;
  if (saving || switchingSpace) {
    notify("Finishing the previous change.");
    return false;
  }
  switchingSpace = true;
  $("#app").inert = true;
  try {
    const data = await requestApi(statePath(space));
    st.space = space;
    sessionStorage.setItem("tracker-space", space);
    installState(data);
    resetFilters();
    draft = null;
    Object.assign(st, {
      goal: "",
      group: "all",
      person: "all",
      status: "",
      kq: "",
    });
    render();
    return true;
  } catch (error) {
    if (error.status === 401) location.reload();
    else notify(error.message);
    return false;
  } finally {
    switchingSpace = false;
    $("#app").inert = false;
  }
}
async function requestApi(path, options = {}) {
  const res = await fetch("/worktracker/api/" + path, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
  });
  const value = await res.json();
  if (!res.ok)
    throw Object.assign(
      new Error(value.error || "The server could not complete this request."),
      { status: res.status },
    );
  return value;
}
function installState(data) {
  people = data.directory.map((m) => [
    m.name,
    m.name
      .split(/\s+/)
      .map((s) => s[0])
      .slice(0, 2)
      .join("")
      .toUpperCase(),
    "",
    "",
    "",
  ]);
  st.user = data.user;
  db = data.db;
  revision = data.revision;
}
async function commit(mutate) {
  if (saving) {
    notify("Finishing the previous change.");
    return false;
  }
  saving = true;
  const previous = structuredClone(db);
  try {
    mutate();
    const next = await requestApi(statePath(), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revision, db }),
    });
    db = next.db;
    revision = next.revision;
    return true;
  } catch (error) {
    db = previous;
    if (error.status === 409) {
      try {
        const fresh = await requestApi(statePath());
        installState(fresh);
        close();
        draft = null;
        render();
      } catch {}
      notify(
        "Another employee saved changes. Review the current workspace and retry.",
      );
    } else if (error.status === 401) {
      location.reload();
    } else notify(error.message);
    return false;
  } finally {
    saving = false;
  }
}
async function showSignIn() {
  $("#app").innerHTML =
    '<main class="login"><img class="diracmark" alt="Dirac Robotics" src="/brands/dirac-mark.png"><h1>Dirac Work Tracker</h1><p>Sign in with your Dirac Robotics Google account.</p><div id="signin"></div><p role="status" id="loginmessage"></p></main>';
  const config = await requestApi("session");
  if (!config.client) {
    $("#loginmessage").textContent =
      "Company Google sign-in is awaiting configuration.";
    return;
  }
  const client = document.createElement("script");
  client.src = "https://accounts.google.com/gsi/client";
  client.onload = () => {
    google.accounts.id.initialize({
      client_id: config.client,
      nonce: config.nonce,
      hd: "diracrobotics.com",
      auto_select: false,
      callback: async ({ credential }) => {
        try {
          await requestApi("session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential }),
          });
          location.reload();
        } catch (error) {
          $("#loginmessage").textContent =
            error.message + " Reload to try again.";
        }
      },
    });
    google.accounts.id.renderButton($("#signin"), {
      theme: "outline",
      size: "large",
      text: "signin_with",
    });
  };
  client.onerror = () =>
    ($("#loginmessage").textContent =
      "Google sign-in did not load. Refresh to retry.");
  document.head.appendChild(client);
}
async function launch() {
  try {
    const data = await requestApi(statePath());
    installState(data);
    st.month = today().slice(0, 7);
    render();
  } catch (e) {
    if (e.status === 401) {
      try {
        await showSignIn();
      } catch {
        $("#loginmessage").textContent =
          "Sign-in service unavailable. Refresh to retry.";
      }
    } else $("#app").textContent = e.message;
  }
}
let refreshing = false;
async function refreshWorkspace() {
  if (
    switchingSpace ||
    refreshing ||
    saving ||
    document.hidden ||
    !people.length ||
    modal ||
    draft ||
    $(".menu") ||
    document.activeElement?.matches("input,textarea,select")
  )
    return;
  refreshing = true;
  const start = revision,
    space = st.space;
  try {
    const data = await requestApi(statePath());
    if (
      saving ||
      modal ||
      draft ||
      switchingSpace ||
      st.space !== space ||
      revision !== start ||
      document.activeElement?.matches("input,textarea,select")
    )
      return;
    if (data.revision !== revision || data.directory.length !== people.length) {
      installState(data);
      render();
    }
  } catch (e) {
    if (e.status === 401 || e.status === 403) location.reload();
  } finally {
    refreshing = false;
  }
}
window.addEventListener("focus", refreshWorkspace);
setInterval(refreshWorkspace, 45000);
const st = {
  view: "work",
  space:
    sessionStorage.getItem("tracker-space") === "personal"
      ? "personal"
      : "team",
  user: 0,
  month: "2026-12",
  goal: "",
  mine: false,
  open: new Set(["p1"]),
  q: "",
  owner: "",
  stage: "",
  outcome: "",
  constraints: "",
  cadence: "",
  minProgress: "",
  maxProgress: "",
  kmode: "person",
  person: "all",
  group: "all",
  groupBy: "project",
  kq: "",
  status: "",
};
let modal = null,
  lastFocus = null;
const $ = (s) => document.querySelector(s),
  id = (type, i) => db[type].find((x) => x.id === i),
  pname = (i) => people[i][0],
  today = () => {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
  },
  uid = () =>
    crypto.randomUUID?.() ||
    "id" + Date.now().toString(36) + Math.random().toString(36).slice(2);
function fmt(v, month = false) {
  return new Intl.DateTimeFormat(
    "en-US",
    month
      ? { month: "long", year: "numeric" }
      : { month: "short", day: "numeric", year: "numeric" },
  ).format(new Date(v + (month ? "-01" : "") + "T12:00:00"));
}
function attr(action, val = "") {
  return 'data-act="' + action + '" data-val="' + E(val) + '"';
}
function btn(label, act, val = "", cls = "btn", icon = "") {
  return (
    '<button type="button" class="' +
    cls +
    '" ' +
    attr(act, val) +
    ">" +
    (icon ? ic(icon, "smalli") : "") +
    E(label) +
    "</button>"
  );
}
function ib(label, act, val, icon) {
  return (
    '<button class="iconbtn" aria-label="' +
    E(label) +
    '" title="' +
    E(label) +
    '" ' +
    attr(act, val) +
    ">" +
    ic(icon, "smalli") +
    "</button>"
  );
}
function av(n, size = "") {
  let p = people[n];
  return (
    '<span class="avatar ' +
    size +
    '" title="' +
    E(p[0]) +
    '" >' +
    E(p[1]) +
    "</span>"
  );
}
const quantity = (n, word) => n + " " + word + (n === 1 ? "" : "s");
const stack = (ids) =>
  '<span class="stack" aria-label="' +
  E(ids.map(pname).join(", ")) +
  '">' +
  ids.map((i) => av(i)).join("") +
  "</span>";
const badge = (s) =>
  '<span class="badge ' +
  ({
    Done: "green",
    Useful: "green",
    "In progress": "amber",
    "In review": "purple",
    Reading: "bluebg",
    Rejected: "rose",
    Blocked: "rose",
  }[s] || "grey") +
  '"><i></i>' +
  E(s) +
  "</span>";
const bar = (v) =>
  '<span class="bar"><i style="width:' + Number(v) + '%"></i></span>';
const projects = (goalId) => db.projects.filter((x) => x.parent === goalId),
  tasks = (p) => db.tasks.filter((t) => t.parent === p),
  goals = () => db.goals.filter((g) => g.month === st.month);
function notify(msg) {
  $("#toast").textContent = msg;
  $("#toast").className = "show";
  clearTimeout(notify.t);
  notify.t = setTimeout(() => ($("#toast").className = ""), 3400);
}
const search = (knowledge = false) =>
  '<label class="search">' +
  ic("search", "smalli") +
  '<input id="' +
  (knowledge ? "kq" : "q") +
  '" aria-label="Search ' +
  (knowledge ? "knowledge" : "work") +
  '" type="search" placeholder="Search ' +
  (knowledge ? "knowledge" : "work") +
  '…" value="' +
  E(st[knowledge ? "kq" : "q"]) +
  '"></label>';
function render() {
  if (draft && st.view !== "work") draft = null;
  const w = st.view === "work",
    name = w ? "Work tracker" : "Knowledge tracker";
  $("#app").innerHTML =
    '<div class="shell"><aside class="side"><div class="brand"><img class="diracmark" alt="" src="/brands/dirac-mark.png"><span>Dirac Work Tracker</span></div><div class="eyebrow">Workspace</div>' +
    ["work", "knowledge"]
      .map(
        (v, i) =>
          "<button " +
          attr("view", v) +
          ' title="' +
          (i ? "Knowledge tracker" : "Work tracker") +
          '" class="nav ' +
          (st.view === v ? "active" : "") +
          '">' +
          ic(i ? "book" : "tree") +
          "<span>" +
          (i ? "Knowledge tracker" : "Work tracker") +
          "</span></button>",
      )
      .join("") +
    '<div class="profile"><button ' +
    attr("signout") +
    ' title="Sign out">' +
    av(st.user, "big") +
    '<span class="identity"><b>' +
    E(pname(st.user)) +
    "</b><small>Sign out</small></span>" +
    ic("swap", "smalli") +
    '</button></div></aside><main class="main"><header class="top"><div class="crumb">' +
    ic("layers", "smalli") +
    "<span>Workspace</span>" +
    ic("right", "smalli") +
    "<b>" +
    name +
    '</b></div><button class="members" ' +
    attr("members") +
    ">" +
    stack(people.slice(0, 3).map((_, i) => i)) +
    "<span>" +
    people.length +
    ' members</span></button></header><div class="content"><div class="titleline"><div><h1>' +
    name +
    '</h1></div><div class="actions">' +
    (w
      ? btn(fmt(st.month, true), "month", "", "month", "calendar") +
        btn(
          st.space === "personal" ? "New personal goal" : "New team goal",
          "edit-goal",
          "",
          "btn primary",
          "plus",
        )
      : btn("Add note", "edit-entry", "", "btn primary", "plus")) +
    "</div></div>" +
    '<div class="spacebar"><div class="spacetabs" aria-label="Workspace visibility">' +
    [
      ["team", w ? "Team goals" : "Team research"],
      ["personal", w ? "My goals" : "My research"],
    ]
      .map(
        ([key, label]) =>
          "<button " +
          attr("space", key) +
          ' aria-pressed="' +
          (st.space === key) +
          '">' +
          ic(key === "team" ? "users" : "user", "smalli") +
          label +
          "</button>",
      )
      .join("") +
    "</div>" +
    '<span class="audience">' +
    (st.space === "personal" ? "Only visible to you" : "Visible to the team") +
    "</span></div>" +
    (w ? workView() : knowledgeView()) +
    "</div></main></div>";
  sizeGraph();
}
function filtering() {
  return (
    st.mine ||
    [
      "owner",
      "stage",
      "q",
      "outcome",
      "constraints",
      "cadence",
      "minProgress",
      "maxProgress",
    ].some((k) => st[k] !== "")
  );
}
function test(x) {
  const txt = [
    x.title,
    x.outcome,
    x.constraints,
    x.stage,
    ...x.owners.map(pname),
  ]
    .join(" ")
    .toLowerCase();
  return (
    (!st.mine || x.owners.includes(st.user)) &&
    (st.owner === "" || x.owners.includes(+st.owner)) &&
    (!st.stage || x.stage === st.stage) &&
    txt.includes(st.q.toLowerCase()) &&
    x.outcome.toLowerCase().includes(st.outcome.toLowerCase()) &&
    (x.constraints || "")
      .toLowerCase()
      .includes(st.constraints.toLowerCase()) &&
    (st.minProgress === "" || x.progress >= Number(st.minProgress)) &&
    (st.maxProgress === "" || x.progress <= Number(st.maxProgress)) &&
    (!st.cadence || x.logs?.some((l) => l.kind === st.cadence))
  );
}
let draft = null;
const zoomState = { work: "auto", knowledge: "auto" };
const sizes = {
  width: 960,
  rootX: 28,
  rootW: 219,
  groupX: 362,
  groupW: 216,
  leafX: 685,
  leafW: 247,
};
function branchButton(action, value, label) {
  return (
    '<button class="socket" ' +
    attr(action, value) +
    ' title="' +
    E(label) +
    '" aria-label="' +
    E(label) +
    '">' +
    ic("plus", "smalli") +
    "</button>"
  );
}
function schedule(item) {
  if (item.stage === "Done") return "done";
  return item.dueDate && item.dueDate < today() ? "overdue" : "pending";
}
function nodeFace(title, action, value, body) {
  const collection = { "detail-project": "projects", "detail-task": "tasks" }[
    action
  ];
  const item = collection && id(collection, value),
    timing = item ? schedule(item) : "";
  const hint = item
    ? title +
      " · " +
      timing +
      (item.dueDate ? " · Due " + fmt(item.dueDate) : "")
    : title;
  return (
    '<button type="button" class="nodeface ' +
    timing +
    '" ' +
    attr(action, value) +
    ' title="' +
    E(hint) +
    '" aria-label="' +
    E(title) +
    '">' +
    body +
    "</button>"
  );
}
function nodeBox(kind, x, y, w, h, body) {
  return (
    '<div class="node ' +
    kind +
    '" style="left:' +
    x +
    "px;top:" +
    (y - h / 2) +
    "px;width:" +
    w +
    "px;height:" +
    h +
    'px">' +
    body +
    "</div>"
  );
}
function connect(x, y, ex, ey, timing = "") {
  const mid = (x + ex) / 2;
  return (
    '<path class="' +
    timing +
    '" d="M ' +
    x +
    " " +
    y +
    " C " +
    mid +
    " " +
    y +
    ", " +
    mid +
    " " +
    ey +
    ", " +
    ex +
    " " +
    ey +
    '"/>'
  );
}
function draftFace(kind) {
  return (
    '<form id="branchform"><input aria-label="' +
    kind +
    ' name" name="title" placeholder="' +
    kind +
    ' name" maxlength="160" autocomplete="off" required><button aria-label="Save ' +
    kind.toLowerCase() +
    '" title="Save">' +
    ic("check", "smalli") +
    "</button>" +
    ib("Cancel", "cancel-draft", "", "close") +
    "</form>"
  );
}
function layoutTree({ root, groups, empty }, top, minimumHeight) {
  const s = sizes,
    leafStep = 53,
    groupGap = 22;
  let y = 0,
    lines = "",
    nodes = "";
  const heights = groups.map((g) =>
    Math.max(g.h || 76, g.children.length * leafStep - 9),
  );
  const rowsHeight =
    heights.reduce((a, b) => a + b, 0) +
    Math.max(0, groups.length - 1) * groupGap;
  const chartHeight = Math.max(minimumHeight, rowsHeight + 30);
  y = top + (chartHeight - rowsHeight) / 2;
  const centers = heights.map((h) => {
    const c = y + h / 2;
    y += h + groupGap;
    return c;
  });
  const rootY = centers.length
    ? (centers[0] + centers.at(-1)) / 2
    : top + chartHeight / 2;
  nodes += nodeBox("rootnode", s.rootX, rootY, s.rootW, 128, root);
  groups.forEach((g, i) => {
    const cy = centers[i],
      start = cy - ((g.children.length - 1) * leafStep) / 2;
    lines += connect(s.rootX + s.rootW, rootY, s.groupX, cy, g.timing);
    nodes += nodeBox(
      g.draft ? "draftgroup" : "groupnode",
      s.groupX,
      cy,
      s.groupW,
      g.h || 76,
      g.body,
    );
    g.children.forEach((c, j) => {
      const ly = start + j * leafStep;
      lines += connect(s.groupX + s.groupW, cy, s.leafX, ly, c.timing);
      nodes += nodeBox(
        c.draft ? "draftleaf" : "leafnode",
        s.leafX,
        ly,
        s.leafW,
        44,
        c.body,
      );
    });
  });
  if (!groups.length && empty) {
    nodes +=
      '<div class="mapempty" style="top:' + rootY + 'px">' + empty + "</div>";
  }
  return { nodes, lines, height: chartHeight };
}
function flowMap({ trees, labels }) {
  const s = sizes;
  let nodes = "",
    lines = "",
    top = 62;
  for (const tree of trees) {
    const layout = layoutTree(tree, top, trees.length === 1 ? 355 : 164);
    nodes += layout.nodes;
    lines += layout.lines;
    top += layout.height + 16;
  }
  const H = top + 2;
  return (
    '<div class="board"><div class="viewport" tabindex="0" aria-label="Workflow canvas"><div class="plane" style="width:' +
    s.width +
    "px;height:" +
    H +
    'px"><svg aria-hidden="true" class="wires" width="' +
    s.width +
    '" height="' +
    H +
    '">' +
    lines +
    "</svg>" +
    labels
      .map(
        (l, i) =>
          '<div class="lane" style="left:' +
          [s.rootX, s.groupX, s.leafX][i] +
          'px">' +
          ic(["flag", "layers", "tree"][i], "smalli") +
          E(l) +
          "</div>",
      )
      .join("") +
    nodes +
    '</div></div><div class="boardfoot"><span class="panhelp">' +
    ic("hand", "smalli") +
    " Drag canvas to pan</span>" +
    (st.view === "work"
      ? '<div class="legend"><span>Pending</span><span>Overdue</span><span>Done</span></div>'
      : "") +
    '<div class="zoom">' +
    ib("Zoom out", "zoom", "out", "minus") +
    '<span id="zoomvalue"></span>' +
    ib("Zoom in", "zoom", "in", "plus") +
    "<i></i>" +
    ib("Fit map", "zoom", "fit", "fit") +
    "</div></div></div>"
  );
}
function fitGraph() {
  const v = $(".viewport"),
    p = $(".plane");
  if (!v || !p) return;
  const scale = zoomState[st.view];
  const auto = Math.min(1.2, (v.clientWidth - 2) / sizes.width);
  const z =
    scale === "fit"
      ? Math.min(auto, (v.clientHeight - 2) / p.offsetHeight)
      : scale === "auto"
        ? Math.max(0.78, Math.min(auto, (v.clientHeight - 2) / p.offsetHeight))
        : scale;
  p.style.zoom = z;
  $("#zoomvalue").textContent = Math.round(z * 100) + "%";
}
function sizeGraph() {
  fitGraph();
  if (draft) {
    const f = $("#branchform input");
    if (f) {
      f.focus({ preventScroll: true });
      f.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
}
function filterChips() {
  const labels = {
    owner: st.owner !== "" ? pname(+st.owner) : "",
    stage: st.stage,
    outcome: st.outcome,
    constraints: st.constraints,
    cadence: st.cadence,
    minProgress: st.minProgress && "≥ " + st.minProgress + "%",
    maxProgress: st.maxProgress && "≤ " + st.maxProgress + "%",
  };
  return Object.entries(labels)
    .filter(([, v]) => v)
    .map(([k, v]) => btn(v + " ×", "clear", k, "chip"))
    .join("");
}
function workView() {
  const monthGoals = goals();
  const selected = monthGoals.find((g) => g.id === st.goal);
  if (!selected) st.goal = "";
  if (!monthGoals.length)
    return (
      '<div class="empty">No goals for ' +
      fmt(st.month, true) +
      ". " +
      btn("Add a monthly goal", "edit-goal", "", "textbtn") +
      "</div>"
    );
  return (
    '<div class="tools"><div class="actions"><button class="picker" ' +
    attr("goals") +
    ">" +
    ic("flag", "smalli") +
    "<span>" +
    E(selected ? selected.title : "All monthly goals") +
    "</span>" +
    ic("down", "smalli") +
    '</button><div class="mode">' +
    btn("All work", "mine", "0", st.mine ? "" : "sel") +
    btn("My work", "mine", "1", st.mine ? "sel" : "") +
    '</div></div><div class="actions">' +
    search() +
    btn("Filters", "filters", "", "btn", "filter") +
    "</div></div>" +
    (filterChips()
      ? '<div class="pills filters">' + filterChips() + "</div>"
      : "") +
    '<div id="workresults">' +
    workResults() +
    "</div>"
  );
}
function statusIcon(s) {
  return ic(
    {
      Done: "done",
      "In progress": "half",
      "In review": "review",
      Blocked: "blocked",
      Useful: "done",
      Rejected: "blocked",
      Reading: "book",
      Inconclusive: "circle",
    }[s] || "circle",
    "smalli",
  );
}
function goalTree(g) {
  const ps = projects(g.id),
    active = filtering(),
    groups = [];
  let taskCount = 0,
    projectCount = 0;
  const progress = ps.length
    ? Math.round(ps.reduce((sum, p) => sum + p.progress, 0) / ps.length)
    : 0;
  const root =
    nodeFace(
      g.title,
      "detail-goal",
      g.id,
      '<span class="rootlabel">' +
        ic("flag", "smalli") +
        E(g.scope) +
        " goal</span><strong>" +
        E(g.title) +
        '</strong><span class="rootprogress">' +
        bar(progress) +
        progress +
        "%</span>",
    ) + branchButton("branch-project", g.id, "Add a project to " + g.title);
  for (const p of ps) {
    const children = tasks(p.id).filter((t) => !active || test(t));
    if (active && !test(p) && !children.length && draft?.parent !== p.id)
      continue;
    taskCount += children.length;
    projectCount++;
    const face = nodeFace(
      p.title,
      "detail-project",
      p.id,
      '<span class="projecttitle">' +
        ic("folder") +
        "<strong>" +
        E(p.title) +
        '</strong></span><span class="nodefoot"><span class="stageline">' +
        statusIcon(p.stage) +
        E(p.stage) +
        "</span>" +
        stack(p.owners) +
        "</span>",
    );
    const leaves = children.map((t) => ({
      timing: schedule(t),
      body: nodeFace(
        t.title,
        "detail-task",
        t.id,
        '<span class="stateicon" title="' +
          E(t.stage) +
          '">' +
          statusIcon(t.stage) +
          '</span><span class="leafname">' +
          E(t.title) +
          "</span>",
      ),
    }));
    if (draft?.kind === "task" && draft.parent === p.id)
      leaves.push({ draft: true, body: draftFace("Task") });
    groups.push({
      timing: schedule(p),
      body:
        face + branchButton("branch-task", p.id, "Add a task to " + p.title),
      children: leaves,
    });
  }
  if (draft?.kind === "project" && draft.parent === g.id)
    groups.push({ draft: true, body: draftFace("Project"), children: [] });
  if (!groups.length && active && !test({ ...g, progress })) return null;
  return {
    root,
    groups,
    projectCount,
    taskCount,
    empty:
      ps.length && active
        ? "No matching projects or tasks."
        : btn("Add project", "branch-project", g.id, "textbtn", "plus"),
  };
}
function workResults() {
  const trees = goals()
    .filter((g) => !st.goal || g.id === st.goal)
    .map(goalTree)
    .filter(Boolean);
  if (!trees.length)
    return (
      '<div class="empty">No matching work. ' +
      btn("Clear filters", "reset", "", "textbtn") +
      "</div>"
    );
  return flowMap({
    trees,
    labels: [
      quantity(trees.length, "monthly goal"),
      quantity(
        trees.reduce((sum, t) => sum + t.projectCount, 0),
        "project",
      ),
      quantity(
        trees.reduce((sum, t) => sum + t.taskCount, 0),
        "task",
      ),
    ],
  });
}
function groupType() {
  return st.kmode === "person" ? "person" : st.groupBy;
}
function groupField(k) {
  return groupType() === "person"
    ? String(k.author)
    : groupType() === "project"
      ? k.project
      : k.direction;
}
function groupItems() {
  if (groupType() === "person" && st.space === "personal")
    return [[String(st.user), pname(st.user)]];
  if (groupType() === "person") return people.map((p, i) => [String(i), p[0]]);
  if (groupType() === "project")
    return [
      ...db.projects.map((p) => [p.id, p.title]),
      ...(db.entries.some((k) => !k.project)
        ? [["", "Unlinked research"]]
        : []),
    ];
  return [...new Set(db.entries.map((k) => k.direction))]
    .sort()
    .map((d) => [d, d || "Unspecified direction"]);
}
function selectedGroup() {
  return st.kmode === "person" ? st.person : st.group;
}
function knowledgeView() {
  const mode = groupType(),
    v = selectedGroup(),
    label = groupItems().find(([id]) => id === v)?.[1] || "";
  return (
    '<div class="tools"><div class="actions"><div class="mode">' +
    [
      ["People", "person"],
      ["Projects", "project"],
      ["Search all", "search"],
    ]
      .map(([title, key]) =>
        btn(title, "group-mode", key, mode === key ? "sel" : ""),
      )
      .join("") +
    "</div>" +
    (v !== "all" ? btn(label + " ×", "index", "all", "chip") : "") +
    '</div><div class="actions">' +
    search(true) +
    btn(st.status || "Verdict", "verdict", "", "btn", "filter") +
    '</div></div><div id="library">' +
    library() +
    "</div>"
  );
}
function library() {
  if (groupType() === "search") {
    const matches = db.entries
      .filter(
        (k) =>
          (!st.status || st.status === k.status) &&
          [
            k.title,
            k.outcome,
            k.direction,
            k.source,
            k.file?.name,
            pname(k.author),
            id("projects", k.project)?.title,
            id("tasks", k.task)?.title,
            k.status,
          ]
            .join(" ")
            .toLowerCase()
            .includes(st.kq.toLowerCase()),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    return (
      '<div class="researchtable"><table><thead><tr><th>Research</th><th>Contributor</th><th>Project</th><th>Verdict</th><th>Updated</th></tr></thead><tbody>' +
      matches
        .map(
          (k) =>
            "<tr><td>" +
            btn(k.title, "detail-entry", k.id, "textbtn") +
            (k.file ? "<small>" + E(k.file.name) + "</small>" : "") +
            "</td><td>" +
            E(pname(k.author)) +
            "</td><td>" +
            E(id("projects", k.project)?.title || "—") +
            "</td><td>" +
            badge(k.status) +
            "</td><td>" +
            fmt(k.date) +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table>" +
      (!matches.length
        ? '<div class="empty">No research entries found.</div>'
        : "") +
      "</div>"
    );
  }
  const groups = [],
    v = selectedGroup(),
    mode = groupType();
  let count = 0;
  for (const [value, title] of groupItems()) {
    if (v !== "all" && value !== v) continue;
    const items = db.entries
      .filter(
        (k) =>
          groupField(k) === value &&
          (!st.status || st.status === k.status) &&
          [
            k.title,
            k.outcome,
            k.direction,
            k.source,
            pname(k.author),
            id("projects", k.project)?.title,
            id("tasks", k.task)?.title,
            k.status,
          ]
            .join(" ")
            .toLowerCase()
            .includes(st.kq.toLowerCase()),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    if (!items.length && (st.kq || st.status)) continue;
    count += items.length;
    const glyph =
      mode === "person"
        ? av(+value)
        : ic(mode === "project" ? "folder" : "layers");
    const body =
      nodeFace(
        title,
        "index",
        value,
        '<span class="projecttitle">' +
          glyph +
          "<strong>" +
          E(title) +
          '</strong></span><span class="researchcount">' +
          quantity(items.length, "note") +
          "</span>",
      ) + branchButton("branch-entry", value, "Add research to " + title);
    groups.push({
      body,
      h: 64,
      children: items.map((k) => ({
        body: nodeFace(
          k.title,
          "detail-entry",
          k.id,
          '<span class="stateicon" title="' +
            E(k.status) +
            '">' +
            statusIcon(k.status) +
            '</span><span class="leafname">' +
            E(k.title) +
            "</span>",
        ),
      })),
    });
  }
  const root = nodeFace(
    "Show all research",
    "index",
    "all",
    '<span class="rootlabel">' +
      ic("book", "smalli") +
      'Knowledge</span><strong>Research library</strong><span class="rootmeta">' +
      quantity(count, "note") +
      "</span>",
  );
  return flowMap({
    trees: [{ root, groups, empty: "No research matches this view." }],
    labels: [
      "Library",
      mode === "person"
        ? "People"
        : mode === "project"
          ? "Projects"
          : "Research directions",
      "Research notes",
    ],
  });
}
function quickBranch(kind, parent) {
  draft = { kind, parent };
  close();
  render();
}
async function saveBranch(f) {
  const title = f.elements.title.value.trim();
  if (!title) {
    f.elements.title.focus();
    return;
  }
  const { kind, parent } = draft,
    record = {
      id: uid(),
      title,
      parent,
      owners: [st.user],
      startDate: today(),
      dueDate: "",
      stage: "Planned",
      progress: 0,
      outcome: "",
      constraints: "",
      logs: [],
    };
  if (!(await commit(() => db[plural[kind]].push(record)))) return;
  draft = null;
  resetFilters();
  render();
  const newNode = [...document.querySelectorAll(".nodeface")].find(
    (b) => b.dataset.val === record.id,
  );
  newNode?.focus({ preventScroll: true });
  newNode?.scrollIntoView({ block: "nearest", inline: "nearest" });
  notify(kind === "task" ? "Task added" : "Project added");
}
function researchForm(i = "", branch = null) {
  const x = id("entries", i),
    mode = groupType(),
    target = branch ?? selectedGroup();
  const author =
    x?.author ?? (mode === "person" && target !== "all" ? +target : st.user);
  const project =
    x?.project ?? (mode === "project" && target !== "all" ? target : "");
  const direction =
    x?.direction ?? (mode === "direction" && target !== "all" ? target : "");
  modal = { type: "edit", entity: "entry", id: i };
  const details =
    '<details class="options"><summary>Source, links & details</summary>' +
    field(
      "Source",
      input("source", x?.source, 'placeholder="Paper title or URL"'),
    ) +
    '<div class="two">' +
    field(
      "Contributor",
      select(
        "author",
        st.space === "personal"
          ? [[st.user, pname(st.user)]]
          : people.map((p, i) => [i, p[0]]),
        author,
      ),
    ) +
    field("Verdict", select("status", verdicts, x?.status || "Reading")) +
    "</div>" +
    field("Research direction", input("direction", direction)) +
    '<div class="two">' +
    field(
      "Project",
      select(
        "project",
        [["", "No project"], ...db.projects.map((p) => [p.id, p.title])],
        project,
      ),
    ) +
    field(
      "Task",
      select(
        "task",
        [["", "No task"], ...tasks(project).map((t) => [t.id, t.title])],
        x?.task || "",
      ),
    ) +
    "</div>" +
    field(
      "Attach a file",
      input("file", "", 'type="file" accept=".pdf,.md,.txt"') +
        '<small class="filehint">' +
        (x?.file ? E(x.file.name) + " · " : "") +
        "PDF, TXT, or Markdown · up to 2 MB</small>",
    ) +
    "</details>";
  const context = [pname(author), id("projects", project)?.title, direction]
    .filter(Boolean)
    .map(E)
    .join(" · ");
  panel(
    x ? "Edit research note" : "Add research note",
    '<form id="editor"><div class="contextline">' +
      ic("book", "smalli") +
      context +
      "</div>" +
      field(
        "Research note",
        ta(
          "note",
          x ? [x.title, x.outcome].filter(Boolean).join("\n") : "",
          'required rows="5" placeholder="Paste a note from Claude or write what you learned…"',
        ),
      ) +
      details +
      '<div class="composefoot">' +
      btn("Copy Claude prompt", "claude", "", "subtle", "copy") +
      '<button type="submit" class="btn primary">' +
      (x ? "Save changes" : "Add note") +
      "</button></div></form>",
  );
  $("#editor [name=note]").focus();
}
function noteMetadata(raw) {
  const lines = [],
    metadata = {};
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^\s*(Verdict|Source):\s*(.+?)\s*$/i);
    if (match?.[1].toLowerCase() === "source") {
      metadata.source = match[2];
      continue;
    }
    if (match) {
      const status = verdicts.find(
        (v) => v.toLowerCase() === match[2].toLowerCase(),
      );
      if (status) {
        metadata.status = status;
        continue;
      }
    }
    lines.push(line);
  }
  return { text: lines.join("\n").trim(), metadata };
}
function readNote(raw) {
  const lines = raw.trim().split(/\r?\n/),
    first = lines.shift().trim();
  let title = first.replace(/^(?:title:\s*|#+\s*)/i, "").trim() || first,
    outcome = lines.join("\n").trim();
  if (!outcome || title.length > 160) {
    outcome = raw.trim();
    title = title.split(/(?<=[.!?])\s/)[0];
    if (title.length > 100) title = title.slice(0, 97).trimEnd() + "…";
  }
  return { title, outcome };
}
async function claudePrompt() {
  const prompt =
    "Capture our research as a Dirac Work Tracker note. Write a short, specific title on the first line. Below it, summarize what we read or tested, what we learned, and whether it was useful or rejected. Finish with a Verdict line (Reading, Useful, Rejected, or Inconclusive) formatted as “Verdict: Useful”, and a “Source: …” line if a source is available. If you have access to my open Dirac Work Tracker through browser control, add the note to my selected knowledge branch. Otherwise return the note for me to paste.";
  try {
    await navigator.clipboard.writeText(prompt);
    notify("Claude prompt copied");
  } catch {
    const box = document.createElement("textarea");
    box.value = prompt;
    box.readOnly = true;
    box.setAttribute("aria-label", "Claude prompt to copy");
    box.style.width = "100%";
    $("#editor .composefoot").before(box);
    box.select();
    notify("Select and copy the Claude prompt");
  }
}
function changeZoom(value) {
  const p = $(".plane");
  if (!p) return;
  zoomState[st.view] =
    value === "fit"
      ? "fit"
      : Math.max(
          0.3,
          Math.min(1.8, Number(p.style.zoom) + (value === "in" ? 0.15 : -0.15)),
        );
  fitGraph();
}
let pan = null;
document.addEventListener("pointerdown", (e) => {
  const v = e.target.closest(".viewport");
  if (
    !v ||
    e.button !== 0 ||
    e.target.closest("button,input,form") ||
    e.pointerType === "touch"
  )
    return;
  pan = { x: e.clientX, y: e.clientY, left: v.scrollLeft, top: v.scrollTop, v };
  v.setPointerCapture(e.pointerId);
  v.classList.add("moving");
});
document.addEventListener("pointermove", (e) => {
  if (pan) {
    pan.v.scrollLeft = pan.left + pan.x - e.clientX;
    pan.v.scrollTop = pan.top + pan.y - e.clientY;
  }
});
function endPan() {
  if (pan) pan.v.classList.remove("moving");
  pan = null;
}
document.addEventListener("pointerup", endPan);
document.addEventListener("pointercancel", endPan);
let wireDrag = null,
  suppressClick = false;
function moveTask(taskId, projectId) {
  const t = id("tasks", taskId),
    p = id("projects", projectId);
  if (!t || !p || t.parent === projectId) return;
  panel(
    "Move task",
    "<p>Move <strong>" +
      E(t.title) +
      "</strong> from " +
      E(id("projects", t.parent).title) +
      " to <strong>" +
      E(p.title) +
      '</strong>?</p><div class="end">' +
      btn("Cancel", "close") +
      '<button class="btn primary" id="confirm-move">Move task</button></div>',
  );
  $("#confirm-move").onclick = async () => {
    if (
      !(await commit(() => {
        t.parent = projectId;
        db.entries
          .filter((k) => k.task === taskId)
          .forEach((k) => (k.project = projectId));
      }))
    )
      return;
    close();
    render();
    notify("Task moved");
  };
}
document.addEventListener("pointerdown", (e) => {
  const socket = e.target.closest(".socket");
  if (!socket || e.button !== 0) return;
  wireDrag = {
    socket,
    startX: e.clientX,
    startY: e.clientY,
    id: e.pointerId,
    path: null,
  };
  socket.setPointerCapture(e.pointerId);
});
document.addEventListener("pointermove", (e) => {
  const d = wireDrag;
  if (!d || e.pointerId !== d.id) return;
  if (!d.path && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 5)
    return;
  const svg = $(".wires"),
    matrix = svg.getScreenCTM().inverse();
  if (!d.path) {
    d.path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    d.path.classList.add("inflight");
    svg.append(d.path);
  }
  const r = d.socket.getBoundingClientRect();
  const from = new DOMPoint(
    r.left + r.width / 2,
    r.top + r.height / 2,
  ).matrixTransform(matrix);
  const to = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix),
    mid = (from.x + to.x) / 2;
  d.path.setAttribute(
    "d",
    "M " +
      from.x +
      " " +
      from.y +
      " C " +
      mid +
      " " +
      from.y +
      ", " +
      mid +
      " " +
      to.y +
      ", " +
      to.x +
      " " +
      to.y,
  );
  document.querySelector(".connectable")?.classList.remove("connectable");
  if (d.socket.dataset.act === "branch-task")
    document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest(".leafnode")
      ?.classList.add("connectable");
});
function clearDrag() {
  wireDrag?.path?.remove();
  document.querySelector(".connectable")?.classList.remove("connectable");
  wireDrag = null;
}
document.addEventListener("pointerup", (e) => {
  const d = wireDrag;
  if (!d || e.pointerId !== d.id) return;
  const dragged = Boolean(d.path);
  clearDrag();
  if (!dragged) return;
  suppressClick = true;
  setTimeout(() => (suppressClick = false), 0);
  const target = document.elementFromPoint(e.clientX, e.clientY);
  if (!target?.closest(".viewport")) return;
  const a = d.socket.dataset.act,
    v = d.socket.dataset.val;
  const existing = target.closest('[data-act="detail-task"]');
  if (a === "branch-task" && existing) {
    moveTask(existing.dataset.val, v);
    return;
  }
  if (target.closest(".node")) return;
  if (a === "branch-entry") researchForm("", v);
  else quickBranch(a === "branch-task" ? "task" : "project", v);
});
document.addEventListener("pointercancel", clearDrag);
document.addEventListener(
  "click",
  (e) => {
    if (suppressClick) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);

window.addEventListener("resize", fitGraph);
function menu(anchor, items) {
  closeMenu();
  const m = document.createElement("div");
  m.className = "menu";
  m.innerHTML = items
    .map(
      (it) =>
        "<button " +
        attr(it[1], it[2] ?? "") +
        ' class="' +
        (it[4] ? "chosen" : "") +
        '">' +
        (it[3] || "") +
        "<span>" +
        E(it[0]) +
        "</span></button>",
    )
    .join("");
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect(),
    width = m.offsetWidth;
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - width - 8)) + "px";
  m.style.top =
    (r.bottom + m.offsetHeight + 9 < innerHeight
      ? r.bottom + 5
      : Math.max(6, r.top - m.offsetHeight - 4)) + "px";
  m.querySelector("button")?.focus();
}
function closeMenu() {
  document.querySelector(".menu")?.remove();
}
function panel(title, body, wide = false) {
  $("#app").inert = true;
  if (!$("#overlay").innerHTML) lastFocus = document.activeElement;
  $("#overlay").innerHTML =
    '<div class="layer"><section class="panel ' +
    (wide ? "wide" : "") +
    '" role="dialog" aria-modal="true" aria-labelledby="dialogtitle"><div class="details-top"><h2 id="dialogtitle">' +
    E(title) +
    "</h2>" +
    ib("Close dialog", "close", "", "close") +
    "</div>" +
    body +
    "</section></div>";
  $("#overlay .iconbtn").focus();
}
function close() {
  $("#app").inert = false;
  modal = null;
  $("#overlay").innerHTML = "";
  lastFocus?.focus?.();
}
const field = (label, control) =>
  '<label class="field"><span>' + E(label) + "</span>" + control + "</label>";
const input = (name, val = "", opts = "") =>
  '<input name="' + name + '" value="' + E(val) + '" ' + opts + ">";
const ta = (name, val = "", opts = "") =>
  '<textarea name="' + name + '" ' + opts + ">" + E(val) + "</textarea>";
const select = (name, opts, val, extra = "") =>
  '<select name="' +
  name +
  '" ' +
  extra +
  ">" +
  opts
    .map((it) => {
      const [v, l] = Array.isArray(it) ? it : [it, it];
      return (
        '<option value="' +
        E(v) +
        '" ' +
        (String(val) === String(v) ? "selected" : "") +
        ">" +
        E(l) +
        "</option>"
      );
    })
    .join("") +
  "</select>";
const owners = (ids) =>
  st.space === "personal"
    ? input("owners", st.user, 'type="hidden"')
    : '<div class="field"><span>Owners</span><div class="checks">' +
      people
        .map(
          (p, i) =>
            '<label><input type="checkbox" name="owners" value="' +
            i +
            '" ' +
            (ids.includes(i) ? "checked" : "") +
            ">" +
            E(p[0]) +
            "</label>",
        )
        .join("") +
      "</div></div>";
const end = (submit = "Save changes") =>
  '<div class="end">' +
  btn("Cancel", "close") +
  '<button class="btn primary" type="submit">' +
  E(submit) +
  "</button></div>";
const plural = {
    goal: "goals",
    project: "projects",
    task: "tasks",
    entry: "entries",
  },
  human = {
    goal: "monthly goal",
    project: "project",
    task: "task",
    entry: "research entry",
  };
function edit(type, i = "", parent = "") {
  if (type === "entry") {
    researchForm(i);
    return;
  }
  const old = id(plural[type], i) || {},
    def = old.id ? old : null;
  modal = { type: "edit", entity: type, id: i };
  let content = "",
    parentGoal = old.parent || st.goal || goals()[0]?.id,
    parentProject =
      old.parent ||
      parent ||
      projects(parentGoal)[0]?.id ||
      db.projects[0]?.id ||
      "";
  if (type === "project" && !db.goals.length) {
    edit("goal");
    return;
  }
  if (type === "task" && !db.projects.length) {
    notify("Add a project to hold the task.");
    edit("project");
    return;
  }
  if (type === "project")
    content += field(
      "Monthly goal",
      select(
        "parent",
        db.goals.map((g) => [g.id, fmt(g.month, true) + " · " + g.title]),
        parentGoal,
      ),
    );
  if (type === "task")
    content += field(
      "Project",
      select(
        "parent",
        db.projects.map((p) => [p.id, p.title]),
        parentProject,
      ),
    );
  content += field(
    type === "entry" ? "Paper or research title" : "Title",
    input("title", old.title, 'required maxlength="160"'),
  );
  if (type === "goal") {
    content +=
      '<div class="two">' +
      '<input type="hidden" name="scope" value="' +
      (st.space === "personal" ? "Personal" : "Team") +
      '">' +
      field(
        "Month",
        input("month", old.month || st.month, 'type="month" required'),
      ) +
      "</div>";
    const extra =
      owners(old.owners || [st.user]) +
      field("Intended outcome", ta("outcome", old.outcome));
    content += def
      ? extra
      : '<details class="options"><summary>Owners & outcome</summary>' +
        extra +
        "</details>";
  }
  if (type === "project" || type === "task") {
    content +=
      '<div class="two">' +
      field("Start date", input("startDate", old.startDate, 'type="date"')) +
      field("Due date", input("dueDate", old.dueDate, 'type="date"')) +
      "</div>" +
      owners(old.owners || [st.user]) +
      '<div class="two">' +
      field("Stage", select("stage", stages, old.stage || "Planned")) +
      field(
        "Progress (%)",
        input(
          "progress",
          old.progress ?? 0,
          'type="number" min="0" max="100" step="1" required',
        ),
      ) +
      "</div>" +
      field("Intended outcome", ta("outcome", old.outcome)) +
      field("Constraints", ta("constraints", old.constraints));
  }
  if (def && ["project", "task"].includes(type))
    content += btn("Delete " + type, "delete-item", i, "deletebtn");
  panel(
    (def ? "Edit " : "New ") +
      (type === "goal"
        ? st.space === "personal"
          ? "personal goal"
          : "team goal"
        : human[type]),
    '<form id="editor">' +
      content +
      end(
        def
          ? "Save changes"
          : type === "entry"
            ? "Add knowledge"
            : "Create " + human[type],
      ) +
      "</form>",
    true,
  );
}
function detail(type, i) {
  const x = id(plural[type], i);
  if (!x) return;
  modal = { type: "detail", entity: type, id: i };
  let body =
    '<div class="linebetween"><div class="modalmeta">' +
    (type === "entry"
      ? badge(x.status) + " " + av(x.author) + " " + pname(x.author)
      : type === "goal"
        ? '<span class="chip">' +
          E(x.scope) +
          " monthly goal</span>" +
          E(fmt(x.month, true))
        : badge(x.stage) + " " + x.progress + "% complete") +
    "</div>" +
    btn("Edit", "edit-" + type, i, "btn", "edit") +
    "</div>";
  const block = (title, txt) =>
    '<div class="block"><div class="eyebrow">' +
    E(title) +
    '</div><p class="break">' +
    E(txt || "None recorded") +
    "</p></div>";
  if (type !== "entry")
    body +=
      '<div class="block"><div class="eyebrow">Owners</div><div class="pills">' +
      x.owners
        .map(
          (o) => '<span class="tinyavatar">' + av(o) + E(pname(o)) + "</span>",
        )
        .join("") +
      "</div></div>" +
      block("Intended outcome", x.outcome);
  if (type === "goal") {
    const ps = db.projects.filter((p) => p.parent === i);
    body +=
      '<div class="block"><div class="eyebrow">Projects</div><div class="pills">' +
      ps
        .map((p) => btn(p.title, "detail-project", p.id, "btn", "folder"))
        .join("") +
      btn("Add project", "add-child-project", i, "btn", "plus") +
      "</div></div>";
  }
  if (type === "entry") {
    body +=
      block("Findings and outcomes", x.outcome) +
      block("Research direction", x.direction);
    if (x.source) {
      let url;
      try {
        url = new URL(x.source);
        if (!["http:", "https:"].includes(url.protocol)) url = null;
      } catch {}
      body +=
        '<div class="block"><div class="eyebrow">Source</div>' +
        (url
          ? '<a class="filelink break" target="_blank" rel="noopener noreferrer" href="' +
            E(url.href) +
            '">' +
            E(x.source) +
            "</a>"
          : "<p>" + E(x.source) + "</p>") +
        "</div>";
    }
    if (x.file)
      body +=
        '<div class="block"><div class="eyebrow">Attachment</div>' +
        btn(x.file.name, "download", i, "textbtn", "file") +
        "</div>";
    body +=
      '<div class="block"><div class="eyebrow">Linked work</div><div class="pills">' +
      (x.project
        ? btn(
            id("projects", x.project).title,
            "detail-project",
            x.project,
            "btn",
            "folder",
          )
        : '<span class="muted">No linked project</span>') +
      (x.task
        ? btn(id("tasks", x.task).title, "detail-task", x.task, "btn", "tree")
        : "") +
      "</div></div>" +
      block("Last updated", fmt(x.date));
  }
  if (type === "project" || type === "task") {
    body +=
      '<div class="block"><div class="eyebrow">Schedule</div><p>' +
      E(schedule(x)) +
      " · Start " +
      (x.startDate ? fmt(x.startDate) : "unscheduled") +
      " · Due " +
      (x.dueDate ? fmt(x.dueDate) : "unscheduled") +
      "</p></div>" +
      block("Constraints", x.constraints);
    const parent =
      type === "project" ? id("goals", x.parent) : id("projects", x.parent);
    body +=
      '<div class="block"><div class="eyebrow">' +
      (type === "project" ? "Monthly goal" : "Project") +
      "</div>" +
      btn(
        parent.title,
        type === "project" ? "detail-goal" : "detail-project",
        parent.id,
        "textbtn",
      ) +
      "</div>";
    if (type === "project")
      body +=
        '<div class="block"><div class="eyebrow">Tasks</div><div class="pills">' +
        tasks(i)
          .map((t) => btn(t.title, "detail-task", t.id, "btn"))
          .join("") +
        btn("Add task", "add-child-task", i, "btn", "plus") +
        "</div></div>";
    const ks = db.entries.filter((e) =>
      type === "project" ? e.project === i : e.task === i,
    );
    body +=
      '<div class="block"><div class="eyebrow">Linked research</div><div class="pills">' +
      (ks.length
        ? ks
            .map((k) => btn(k.title, "detail-entry", k.id, "textbtn", "book"))
            .join("")
        : '<span class="muted">No linked research yet.</span>') +
      '</div></div><div class="block"><div class="linebetween"><h3>Progress updates</h3>' +
      btn("Log update", "log", "", "btn", "plus") +
      '</div><div id="logform"></div>' +
      ([...x.logs]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(
          (l) =>
            '<div class="note"><small>' +
            E(l.kind) +
            " · " +
            fmt(l.date) +
            " · " +
            E(pname(l.author)) +
            " · " +
            l.progress +
            "%</small><p>" +
            E(l.text) +
            "</p></div>",
        )
        .join("") || '<p class="sub">No updates yet.</p>') +
      "</div>";
  }
  panel(x.title, body, true);
}
function logForm() {
  const x = id(plural[modal.entity], modal.id);
  $("#logform").innerHTML =
    '<form class="activityform" id="update"><div class="two">' +
    field(
      "Update period",
      select(
        "kind",
        modal.entity === "project" ? ["Daily", "Weekly"] : ["Daily"],
        "Daily",
      ),
    ) +
    field("Date", input("date", today(), 'type="date" required')) +
    '</div><div class="two">' +
    field("Current stage", select("stage", stages, x.stage)) +
    field(
      "Progress (%)",
      input("progress", x.progress, 'type="number" min="0" max="100" required'),
    ) +
    "</div>" +
    field(
      "Outcome this period",
      ta("text", "", 'required placeholder="What changed or was completed?"'),
    ) +
    '<div class="end"><button class="btn primary">Save update</button></div></form>';
  $("#update textarea").focus();
}
function filters() {
  modal = { type: "filters" };
  panel(
    "Filter work",
    '<form id="filters">' +
      field(
        "Owner",
        select(
          "owner",
          [["", "All owners"], ...people.map((p, i) => [i, p[0]])],
          st.owner,
        ),
      ) +
      field(
        "Stage",
        select("stage", [["", "All stages"], ...stages], st.stage),
      ) +
      '<div class="two">' +
      field("Outcome contains", input("outcome", st.outcome)) +
      field("Constraint contains", input("constraints", st.constraints)) +
      "</div>" +
      '<div class="two">' +
      field(
        "Minimum progress (%)",
        input("minProgress", st.minProgress, 'type="number" min="0" max="100"'),
      ) +
      field(
        "Maximum progress (%)",
        input("maxProgress", st.maxProgress, 'type="number" min="0" max="100"'),
      ) +
      "</div>" +
      field(
        "Progress updates",
        select(
          "cadence",
          [["", "Any update period"], "Daily", "Weekly"],
          st.cadence,
        ),
      ) +
      '<div class="end">' +
      btn("Reset", "reset") +
      '<button class="btn primary" type="submit">Apply filters</button></div></form>',
  );
}
function deletion(type, i) {
  const item = id(plural[type], i);
  if (!item) return;
  const children = type === "project" ? tasks(i) : [];
  modal = { type: "delete", entity: type, id: i };
  panel(
    "Delete " + type + "?",
    "<p>" +
      E(item.title) +
      (children.length ? " and " + quantity(children.length, "task") : "") +
      ' will be deleted. Linked research notes will stay in the library.</p><div class="end">' +
      btn("Cancel", "close") +
      btn("Delete " + type, "confirm-delete", i, "btn primary") +
      "</div>",
  );
}
async function confirmDeletion() {
  if (modal?.type !== "delete") return;
  const { id: i, entity: type } = modal;
  const removed = new Set(type === "task" ? [i] : tasks(i).map((t) => t.id));
  if (
    !(await commit(() => {
      db.tasks = db.tasks.filter((t) => !removed.has(t.id));
      if (type === "project")
        db.projects = db.projects.filter((p) => p.id !== i);
      for (const k of db.entries) {
        if (removed.has(k.task)) k.task = "";
        if (type === "project" && k.project === i) k.project = "";
      }
    }))
  )
    return;
  close();
  render();
  notify(type === "project" ? "Project deleted" : "Task deleted");
}
function resetFilters() {
  Object.assign(st, {
    mine: false,
    owner: "",
    stage: "",
    q: "",
    outcome: "",
    constraints: "",
    cadence: "",
    minProgress: "",
    maxProgress: "",
  });
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act]");
  if (!e.target.closest(".menu")) closeMenu();
  if (!b) {
    if (e.target.classList.contains("layer")) close();
    return;
  }
  const a = b.dataset.act,
    v = b.dataset.val;
  closeMenu();
  if (a.startsWith("edit-")) {
    edit(a.slice(5), v);
    return;
  }
  if (a.startsWith("detail-")) {
    detail(a.slice(7), v);
    return;
  }
  switch (a) {
    case "space":
      await switchSpace(v);
      break;
    case "delete-item":
      deletion(modal.entity, v);
      break;
    case "confirm-delete":
      confirmDeletion();
      break;
    case "view":
      draft = null;
      st.view = v;
      render();
      break;
    case "signout":
      requestApi("session", { method: "DELETE" })
        .then(() => location.reload())
        .catch((e) => notify(e.message));
      break;
    case "members":
      panel(
        "Workspace members",
        "<div>" +
          people
            .map(
              (p, i) =>
                '<button class="person" ' +
                attr("visit-person", i) +
                ">" +
                av(i, "big") +
                "<span>" +
                E(p[0]) +
                '<small class="minitext" style="display:block">' +
                E(p[4]) +
                "</small></span>" +
                ic("right", "smalli") +
                "</button>",
            )
            .join("") +
          "</div>",
      );
      break;
    case "visit-person":
      close();
      if (!(await switchSpace("team"))) break;
      Object.assign(st, {
        view: "knowledge",
        kmode: "person",
        person: v,
        kq: "",
        status: "",
      });
      render();
      break;
    case "month":
      modal = { type: "month" };
      panel(
        "Choose month",
        '<form id="monthform">' +
          field(
            "Workspace month",
            input("month", st.month, 'type="month" required'),
          ) +
          end("View month") +
          "</form>",
      );
      break;
    case "goals":
      menu(b, [
        ["All monthly goals", "goal", "", ic("layers", "smalli"), !st.goal],
        ...goals().map((g) => [
          g.title + " · " + g.scope,
          "goal",
          g.id,
          ic("flag", "smalli"),
          g.id === st.goal,
        ]),
        ["Add monthly goal", "edit-goal", "", ic("plus", "smalli")],
      ]);
      break;
    case "goal":
      draft = null;
      st.goal = v;
      resetFilters();
      render();
      break;
    case "mine":
      draft = null;
      st.mine = v === "1";
      render();
      break;
    case "create":
      menu(b, [
        ["Monthly goal", "edit-goal", "", ic("flag")],
        ["Project", "edit-project", "", ic("folder")],
        ["Task", "edit-task", "", ic("tree")],
      ]);
      break;
    case "branch-project":
    case "add-child-project": {
      const g = id("goals", v);
      st.view = "work";
      if (st.goal) st.goal = g.id;
      st.month = g.month;
      quickBranch("project", v);
      break;
    }
    case "branch-task":
    case "add-child-task": {
      const p = id("projects", v),
        g = id("goals", p.parent);
      st.view = "work";
      if (st.goal) st.goal = g.id;
      st.month = g.month;
      quickBranch("task", v);
      break;
    }
    case "cancel-draft":
      draft = null;
      render();
      break;
    case "branch-entry":
      researchForm("", v);
      break;
    case "group-mode":
      st.kmode = v === "person" ? "person" : "work";
      if (v !== "person") {
        st.groupBy = v;
        st.group = "all";
      }
      render();
      break;
    case "claude":
      claudePrompt();
      break;
    case "zoom":
      changeZoom(v);
      break;

    case "filters":
      filters();
      break;
    case "reset":
      resetFilters();
      close();
      render();
      break;
    case "clear":
      st[v] = "";
      render();
      break;
    case "close":
      close();
      break;
    case "log":
      logForm();
      break;
    case "kmode":
      st.kmode = v;
      render();
      break;
    case "index":
      st[st.kmode === "person" ? "person" : "group"] = v;
      render();
      break;
    case "verdict":
      menu(b, [
        ["All verdicts", "status", "", null, !st.status],
        ...verdicts.map((s) => [s, "status", s, null, s === st.status]),
      ]);
      break;
    case "status":
      st.status = v;
      render();
      break;
    case "download": {
      const a = document.createElement("a");
      a.href =
        "/worktracker/api/" +
        (st.space === "personal" ? "personal/" : "") +
        "files/" +
        encodeURIComponent(v);
      a.download = id("entries", v).file.name;
      a.click();
      break;
    }
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "q") {
    st.q = e.target.value;
    $("#workresults").innerHTML = workResults();
    fitGraph();
  }
  if (e.target.id === "kq") {
    st.kq = e.target.value;
    $("#library").innerHTML = library();
    fitGraph();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "groupby") {
    st.groupBy = e.target.value;
    st.group = "all";
    render();
  }
  if (e.target.matches("#editor [name=project]")) {
    const sel = $("#editor [name=task]");
    sel.outerHTML = select(
      "task",
      [["", "No task"], ...tasks(e.target.value).map((t) => [t.id, t.title])],
      "",
    );
  }
  if (e.target.matches("form [name=stage]") && e.target.value === "Done") {
    const progress = e.target.form.elements.progress;
    if (progress) progress.value = 100;
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && wireDrag) {
    clearDrag();
    return;
  }
  if (e.key === "Escape" && draft && !$(".panel")) {
    draft = null;
    render();
    return;
  }
  if (e.key === "Escape") {
    if ($(".menu")) closeMenu();
    else close();
  }
  const p = $(".panel");
  if (p && e.key === "Tab") {
    const xs = [
      ...p.querySelectorAll(
        "button:not(:disabled),input,select,textarea,a[href],summary",
      ),
    ].filter((el) => el.getClientRects().length);
    if (!xs.length) return;
    if (e.shiftKey && document.activeElement === xs[0]) {
      e.preventDefault();
      xs.at(-1).focus();
    }
    if (!e.shiftKey && document.activeElement === xs.at(-1)) {
      e.preventDefault();
      xs[0].focus();
    }
  }
});
const fileData = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve({ name: file.name, data: r.result });
    r.onerror = () => reject(new Error("The selected file could not be read."));
    r.readAsDataURL(file);
  });
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target,
    fd = new FormData(f),
    s = (n) => String(fd.get(n) ?? "").trim();
  if (f.id === "branchform") {
    saveBranch(f);
    return;
  }
  if (f.id === "monthform") {
    draft = null;
    st.month = s("month");
    st.goal = "";
    resetFilters();
    close();
    render();
    return;
  }
  if (f.id === "filters") {
    if (
      s("minProgress") &&
      s("maxProgress") &&
      Number(s("minProgress")) > Number(s("maxProgress"))
    ) {
      notify("Minimum progress must be at or below maximum progress.");
      return;
    }
    [
      "owner",
      "stage",
      "outcome",
      "constraints",
      "cadence",
      "minProgress",
      "maxProgress",
    ].forEach((k) => (st[k] = s(k)));
    close();
    render();
    return;
  }
  if (f.id === "update") {
    const { entity, id: i } = modal,
      x = id(plural[entity], i),
      progress = +s("progress"),
      stage = s("stage");
    if (!s("text")) {
      notify("Enter an outcome for this update.");
      return;
    }
    if (stage === "Done" && progress !== 100) {
      notify("Set progress to 100% for a completed item.");
      return;
    }
    if (
      !(await commit(() => {
        Object.assign(x, { progress, stage });
        x.logs.unshift({
          kind: s("kind"),
          date: s("date"),
          text: s("text"),
          progress,
          author: st.user,
        });
      }))
    )
      return;
    render();
    detail(entity, i);
    notify("Progress update saved");
    return;
  }
  if (f.id !== "editor" || f.dataset.busy) return;
  const { entity: type, id: existing } = modal,
    arr = db[plural[type]],
    old = id(plural[type], existing),
    x = {
      ...(old || {}),
      id: existing || uid(),
      title: s("title"),
      outcome: s("outcome"),
    };
  const note = type === "entry" ? noteMetadata(s("note")) : null;
  if (note) Object.assign(x, readNote(note.text));
  if (!x.title) {
    notify("Enter a title.");
    return;
  }
  if (type !== "entry") {
    x.owners = fd.getAll("owners").map(Number);
    if (!x.owners.length) {
      notify("Choose at least one owner.");
      return;
    }
  }
  if (type === "goal")
    Object.assign(x, { scope: s("scope"), month: s("month") });
  if (type === "project" || type === "task") {
    if (s("startDate") && s("dueDate") && s("startDate") > s("dueDate")) {
      notify("Due date must be on or after the start date.");
      return;
    }
    Object.assign(x, {
      startDate: s("startDate"),
      dueDate: s("dueDate"),
      stage: s("stage"),
      progress: +s("progress"),
      parent: s("parent"),
      constraints: s("constraints"),
      logs: old?.logs || [],
    });
    if (x.stage === "Done" && x.progress !== 100) {
      notify("Set progress to 100% for a completed item.");
      return;
    }
  }
  if (type === "entry") {
    Object.assign(
      x,
      {
        author: +s("author"),
        status: s("status"),
        source: s("source"),
        direction: s("direction"),
        project: s("project"),
        task: s("task"),
        date: today(),
        file: old?.file || null,
      },
      note.metadata,
    );
    const file = f.elements.file.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024 || !/\.(pdf|md|txt)$/i.test(file.name)) {
        notify("Choose a PDF, TXT, or Markdown file up to 2 MB.");
        return;
      }
      f.dataset.busy = "1";
      f.querySelector("[type=submit]").disabled = true;
      try {
        x.file = await fileData(file);
      } catch {
        notify("The file could not be read.");
        return;
      } finally {
        delete f.dataset.busy;
        f.querySelector("[type=submit]").disabled = false;
      }
      if (!f.isConnected) return;
    }
  }
  if (
    !(await commit(() => {
      if (old) arr[arr.findIndex((y) => y.id === existing)] = x;
      else arr.unshift(x);
      if (type === "task" && old && old.parent !== x.parent) {
        db.entries
          .filter((k) => k.task === x.id)
          .forEach((k) => (k.project = x.parent));
      }
    }))
  )
    return;
  if (type === "entry") {
    Object.assign(st, {
      person: String(x.author),
      group: st.groupBy === "project" ? x.project : x.direction,
      kq: "",
      status: "",
    });
  } else {
    const p =
        type === "project"
          ? x
          : type === "task"
            ? id("projects", x.parent)
            : null,
      g = type === "goal" ? x : id("goals", p.parent);
    st.month = g.month;
    if (st.goal) st.goal = type === "goal" && !existing ? "" : g.id;
    if (p) st.open.add(p.id);
    resetFilters();
  }
  close();
  render();
  if (existing) detail(type, x.id);
  notify(
    existing
      ? "Changes saved"
      : type === "entry"
        ? "Research entry added"
        : human[type][0].toUpperCase() + human[type].slice(1) + " created",
  );
});
launch();
