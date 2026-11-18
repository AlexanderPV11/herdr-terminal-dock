// Name strip above a terminal docked by `terminal-dock`: the tab the terminal lives in (so a
// rename follows), its agent status, and a button that takes it out of the dock.
// Block props: { terminal, name }.
import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, spaces, layout, run, props, theme } from "herdr";

const clone = (x) => JSON.parse(JSON.stringify(x));

// Same removal as terminal-dock (a mod cannot import another's code).
function remove(term) {
  const tree = clone(layout());
  const walk = (n) => {
    n.children = (n.children ?? []).filter(c => c.id !== "dock-" + term.replace(/[^A-Za-z0-9]/g, "-"));
    n.children.forEach(walk);
    n.children = n.children.filter(c => !((c.id === "dock-right" || c.id === "dock-bottom") && !(c.children ?? []).length));
  };
  walk(tree);
  run("layout.set", { layout: tree });
}

export default class DockLabel extends View {
  render() {
    const t = theme(), p = props() ?? {}, term = p.terminal;
    const pane = panes().find(x => x.terminal === term);
    let name = String(p.name ?? term ?? "Terminal"), space = "";
    if (pane) for (const s of spaces()) for (const tab of s.tabs ?? []) if (tab.id === pane.tab) { name = tab.name; space = s.name; }
    const color = { working: t.working, blocked: t.blocked, done: t.done, idle: t.idle }[pane?.status] ?? t.dim;
    return h_flex().size_full().px(10).gap(8).items_center().bg(t.chrome).text_size(12).text_color(t.foreground)
      .child(div().size(7).rounded(4).flex_none().bg(color))
      .child(div().flex_none().font_semibold().child(name))
      .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(space))
      .child(div().id("dl-close").size(20).flex_none().flex().items_center().justify_center().rounded(5).cursor_pointer().text_color(t.muted)
        .hover(s => s.bg(t.hover).text_color(t.foreground)).on_click(() => remove(term)).child("✕"));
  }
}
