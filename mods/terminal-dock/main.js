// Terminal dock: put terminals that already exist (other tabs, other spaces) beside or below
// the work area, as layout terminal blocks. Right dock = a column at the right of the tab's
// panes; bottom dock = a row under them. Edits your own layout with layout.set, so it needs a
// personal layout (clone a shipped one first). The same terminal stays in its own tab too.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { panes, spaces, layout, run, props, closeOverlay, notify, theme } from "herdr";

const clone = (x) => JSON.parse(JSON.stringify(x));
const idOf = (term) => "dock-" + term.replace(/[^A-Za-z0-9]/g, "-");

// The node holding the tab block, its parent (the row with the panes) and grandparent (the column).
function anchors(tree) {
  const walk = (n, up) => {
    if (n.content?.tab === "active") return { main: n, body: up[up.length - 1], work: up[up.length - 2] };
    for (const c of n.children ?? []) { const r = walk(c, [...up, n]); if (r) return r; }
    return null;
  };
  return walk(tree, []);
}

// terminal address -> "right" | "bottom", from the live layout.
function docked() {
  const out = {};
  const walk = (n, side) => {
    if (n.content?.terminal) out[n.content.terminal] = side;
    for (const c of n.children ?? []) walk(c, c.id === "dock-right" ? "right" : c.id === "dock-bottom" ? "bottom" : side);
  };
  try { const t = layout(); if (t) walk(t, null); } catch {}
  return Object.fromEntries(Object.entries(out).filter(([, s]) => s));
}

function strip(tree, term) {
  const walk = (n) => {
    n.children = (n.children ?? []).filter(c => c.id !== idOf(term) && c.content?.terminal !== term);
    n.children.forEach(walk);
    n.children = n.children.filter(c => !((c.id === "dock-right" || c.id === "dock-bottom") && !(c.children ?? []).length));
  };
  walk(tree);
}

function put(term, side) {
  const tree = clone(layout()), a = anchors(tree);
  if (!a?.body || !a?.work) return null;
  strip(tree, term);
  // A card: a name strip (mod dock-label) over the terminal itself.
  const block = { id: idOf(term), type: "column", radius: 6, border: { width: 1, color: "border" }, size: { weight: 1 }, children: [
    { id: idOf(term) + "-label", type: "block", content: { mod: "dock-label", props: { terminal: term } }, size: { px: 28 } },
    { id: idOf(term) + "-term", type: "block", content: { terminal: term } },
  ] };
  if (side === "right") {
    let dock = a.body.children.find(c => c.id === "dock-right");
    if (!dock) {
      dock = { id: "dock-right", type: "column", gap: 8, size: { weight: 1 }, children: [] };
      a.body.children.splice(a.body.children.indexOf(a.main) + 1, 0, dock);
    }
    dock.children.push(block);
  } else {
    let dock = a.work.children.find(c => c.id === "dock-bottom");
    if (!dock) {
      dock = { id: "dock-bottom", type: "row", gap: 8, padding: 8, size: { px: 300 }, children: [] };
      a.work.children.splice(a.work.children.indexOf(a.body) + 1, 0, dock);
    }
    dock.children.push(block);
  }
  return tree;
}

function take(term) {
  const tree = clone(layout());
  strip(tree, term);
  return tree;
}

export default class TerminalDock extends View {
  init(_props, cx) { this.handle = cx.focus_handle(); this.note = null; }

  apply(tree, term, expect, cx) {
    if (!tree) { this.note = "This layout has no work area to dock into (needs a tab block inside a row inside a column)."; cx.notify(); return; }
    run("layout.set", { layout: tree });
    cx.timer.after(500, (cx) => {
      const now = docked()[term] ?? null;
      if (now !== expect) {
        this.note = "The layout refused the change. Shipped layouts are read-only: clone yours first.";
        notify({ title: "Terminal dock", body: this.note, level: "warning" });
      } else this.note = null;
      cx.notify();
    });
  }

  rows() {
    const tabs = new Map();
    for (const s of spaces()) for (const t of s.tabs ?? []) tabs.set(t.id, `${s.name} · ${t.name}`);
    return panes().filter(p => p.terminal).map(p => ({ term: p.terminal, where: tabs.get(p.tab) ?? p.tab, title: p.title, status: p.status, cwd: p.cwd }));
  }

  render(cx) {
    const t = theme(), d = docked(), list = this.rows();
    const btn = (id, label, on, action) => h_flex().id(id).h(26).px(10).items_center().rounded(6).border_1().border_color(t.input).text_size(12)
      .cursor_pointer().hover(s => s.bg(t.hover)).when(on, el => el.bg(t.selected)).on_click((_e, cx) => action(cx)).child(label);
    return v_flex().id("terminal-dock").track_focus(this.handle).size_full().min_h(0).p(16).gap(10).bg(t.popover).text_color(t.foreground).text_size(12.8)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(props()?.overlay); cx.stop_propagation(); } })
      .child(h_flex().items_center().child(div().flex_1().text_size(15).font_semibold().child("Terminal dock")).child(div().text_size(11).text_color(t.dim).child("Esc")))
      .child(div().text_size(11.5).text_color(t.dim).child("Show a running terminal beside (→) or under (↓) your panes. It also stays in its own tab."))
      .child(v_flex().id("td-list").flex_1().min_h(0).overflow_y_scrollbar().gap(6)
        .children(list.map((r, i) => h_flex().id(`td-${i}`).w_full().flex_none().px(10).py(8).gap(10).items_center().rounded(8).border_1().border_color(t.border)
          .child(v_flex().flex_1().min_w(0)
            .child(div().truncate().font_medium().child(r.where))
            .child(div().truncate().text_size(11).text_color(t.dim).child(`${r.term} · ${r.title ?? ""}${r.cwd ? " · " + r.cwd : ""}`)))
          .child(btn(`td-r-${i}`, "→ Right", d[r.term] === "right", (cx) => this.apply(put(r.term, "right"), r.term, "right", cx)))
          .child(btn(`td-b-${i}`, "↓ Below", d[r.term] === "bottom", (cx) => this.apply(put(r.term, "bottom"), r.term, "bottom", cx)))
          .when(Boolean(d[r.term]), el => el.child(btn(`td-x-${i}`, "✕ Remove", false, (cx) => this.apply(take(r.term), r.term, null, cx)))))))
      .when(Boolean(this.note), el => el.child(div().text_size(11.5).text_color(t.blocked).child(this.note)));
  }
}
