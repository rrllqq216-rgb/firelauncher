package ru.firelauncher.fireclient.gui;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;
import org.lwjgl.glfw.GLFW;
import ru.firelauncher.fireclient.config.Config;
import ru.firelauncher.fireclient.module.Category;
import ru.firelauncher.fireclient.module.Module;
import ru.firelauncher.fireclient.module.Modules;
import ru.firelauncher.fireclient.module.setting.BoolSetting;
import ru.firelauncher.fireclient.module.setting.ChoiceSetting;
import ru.firelauncher.fireclient.module.setting.Setting;
import ru.firelauncher.fireclient.module.setting.SliderSetting;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class ClickGuiScreen extends Screen {
	private static final int W = 440, H = 280, HEADER = 34, SIDEBAR = 112, MODULE_H = 30, SETTING_H = 20, CHOICE_H = 34;
	private static Category selected = Category.HUD;
	private static final Set<String> expanded = new HashSet<>();

	private final long openedAt = System.currentTimeMillis();
	private final Map<Object, Float> anim = new HashMap<>();
	private double scroll;
	private SliderSetting dragging;
	private int dragX, dragW;

	private record Row(Module module, Setting<?> setting, boolean more, int y, int h) {}

	public ClickGuiScreen() {
		super(Component.literal("FireClient"));
	}

	private int px() { return (width - W) / 2; }
	private int py() { return (height - H) / 2; }
	private int contentX() { return px() + SIDEBAR + 10; }
	private int contentY() { return py() + HEADER + 8; }
	private int contentW() { return W - SIDEBAR - 20; }
	private int contentH() { return H - HEADER - 16; }

	private List<Row> rows() {
		List<Row> rows = new ArrayList<>();
		int y = contentY() - (int) scroll;
		for (Module m : Modules.byCategory(selected)) {
			rows.add(new Row(m, null, false, y, MODULE_H));
			y += MODULE_H + 4;
			boolean open = expanded.contains(m.id);
			int pinned = m.pinnedSettings();
			int shown = open ? m.settings.size() : pinned;
			for (Setting<?> s : m.settings.subList(0, shown)) {
				// Choice buttons get their own line below the name.
				int h = s instanceof ChoiceSetting<?> ? CHOICE_H : SETTING_H;
				rows.add(new Row(m, s, false, y, h));
				y += h + 2;
			}
			if (pinned > 0 && m.settings.size() > pinned) {
				rows.add(new Row(m, null, true, y, SETTING_H));
				y += SETTING_H + 2;
			}
			if (shown > 0) y += 4;
		}
		return rows;
	}

	private float animate(Object key, boolean target) {
		float v = anim.getOrDefault(key, target ? 1f : 0f);
		v += ((target ? 1f : 0f) - v) * 0.3f;
		anim.put(key, v);
		return v;
	}

	@Override
	public void renderBackground(GuiGraphics g, int mouseX, int mouseY, float delta) {
		g.fill(0, 0, width, height, Theme.alpha(0x99000000, openProgress()));
	}

	private float openProgress() {
		float t = Math.min(1f, (System.currentTimeMillis() - openedAt) / 200f);
		return 1 - (1 - t) * (1 - t) * (1 - t);
	}

	@Override
	public void render(GuiGraphics g, int mouseX, int mouseY, float delta) {
		super.render(g, mouseX, mouseY, delta);
		float p = openProgress();
		float scale = 0.94f + 0.06f * p;
		g.pose().pushMatrix();
		g.pose().translate(width / 2f, height / 2f + (1 - p) * 12);
		g.pose().scale(scale, scale);
		g.pose().translate(-width / 2f, -height / 2f);

		int x = px(), y = py();
		Theme.rect(g, x - 1, y - 1, x + W + 1, y + H + 1, Theme.BORDER);
		Theme.rect(g, x, y, x + W, y + H, Theme.PANEL);
		g.fillGradient(x + 1, y, x + W - 1, y + 2, Theme.ACCENT_LIGHT, Theme.ACCENT_DARK);
		g.drawString(font, "Fire", x + 14, y + 13, Theme.ACCENT, true);
		g.drawString(font, "Client", x + 14 + font.width("Fire"), y + 13, Theme.TEXT, true);
		String hint = "Right Shift — закрыть";
		g.drawString(font, hint, x + W - 14 - font.width(hint), y + 13, Theme.MUTED, false);

		renderSidebar(g, mouseX, mouseY, x, y);
		renderModules(g, mouseX, mouseY);
		g.pose().popMatrix();
	}

	private void renderSidebar(GuiGraphics g, int mx, int my, int x, int y) {
		g.fill(x + 1, y + HEADER, x + SIDEBAR, y + H - 1, Theme.SIDEBAR);
		int cy = y + HEADER + 8;
		for (Category c : Category.values()) {
			boolean active = c == selected;
			boolean hover = Theme.inside(mx, my, x + 6, cy, SIDEBAR - 12, 22);
			float a = animate(c, active);
			if (active || hover) Theme.rect(g, x + 6, cy, x + SIDEBAR - 6, cy + 22, active ? Theme.ROW_HOVER : Theme.ROW);
			g.fill(x + 6, cy + 4, x + 6 + (int) (2 * a + 0.5f), cy + 18, Theme.ACCENT);
			g.drawString(font, c.title, x + 14 + (int) (3 * a), cy + 7, active ? Theme.TEXT : Theme.MUTED, false);
			cy += 26;
		}
		int by = y + H - 32;
		boolean hover = Theme.inside(mx, my, x + 6, by, SIDEBAR - 12, 22);
		Theme.rect(g, x + 6, by, x + SIDEBAR - 6, by + 22, hover ? Theme.ACCENT : Theme.ACCENT_DARK);
		g.drawCenteredString(font, "Редактор HUD", x + SIDEBAR / 2, by + 7, Theme.TEXT);
	}

	private void renderModules(GuiGraphics g, int mx, int my) {
		int cx = contentX(), cw = contentW();
		g.enableScissor(cx, contentY(), cx + cw, contentY() + contentH());
		for (Row row : rows()) {
			if (row.more) renderMoreRow(g, row, mx, my, cx, cw);
			else if (row.setting == null) renderModuleRow(g, row, mx, my, cx, cw);
			else renderSettingRow(g, row, mx, my, cx, cw);
		}
		g.disableScissor();
	}

	private void renderModuleRow(GuiGraphics g, Row row, int mx, int my, int cx, int cw) {
		Module m = row.module;
		boolean hover = Theme.inside(mx, my, cx, row.y, cw, row.h);
		Theme.rect(g, cx, row.y, cx + cw, row.y + row.h, hover ? Theme.ROW_HOVER : Theme.ROW);
		float on = animate(m, m.isEnabled());
		g.fill(cx, row.y + 6, cx + 2, row.y + row.h - 6, Theme.alpha(Theme.ACCENT, on));
		g.drawString(font, m.name, cx + 10, row.y + 6, Theme.mix(Theme.MUTED, Theme.TEXT, on), false);
		g.drawString(font, m.description, cx + 10, row.y + 17, Theme.alpha(Theme.MUTED, 0.8f), false);
		Theme.toggle(g, cx + cw - 30, row.y + 10, on);
		if (!m.settings.isEmpty()) {
			String arrow = expanded.contains(m.id) ? "▴" : "▾";
			g.drawString(font, arrow, cx + cw - 44, row.y + 11, hover ? Theme.ACCENT_LIGHT : Theme.MUTED, false);
		}
	}

	private void renderMoreRow(GuiGraphics g, Row row, int mx, int my, int cx, int cw) {
		int x = cx + 14, w = cw - 20;
		boolean hover = Theme.inside(mx, my, x, row.y, w, row.h);
		g.fill(x, row.y, x + w, row.y + row.h, hover ? Theme.ROW_HOVER : 0xFF191416);
		String text = expanded.contains(row.module.id) ? "Свернуть ▴" : "Остальные предметы ▾";
		g.drawCenteredString(font, text, x + w / 2, row.y + 6, hover ? Theme.ACCENT_LIGHT : Theme.MUTED);
	}

	/** Left edges of the choice buttons; the last element is the right edge. */
	private int[] choiceEdges(ChoiceSetting<?> c, int left) {
		int[] edges = new int[c.options().length + 1];
		edges[0] = left;
		for (int i = 0; i < c.options().length; i++) edges[i + 1] = edges[i] + font.width(c.label(i)) + 10;
		return edges;
	}

	private <E extends Enum<E>> void renderChoice(GuiGraphics g, ChoiceSetting<E> c, int mx, int my, int left, int y) {
		int[] edges = choiceEdges(c, left);
		for (int i = 0; i < c.options().length; i++) {
			boolean active = c.options()[i] == c.get();
			boolean hover = Theme.inside(mx, my, edges[i], y + 17, edges[i + 1] - edges[i], 14);
			Theme.rect(g, edges[i] + 1, y + 17, edges[i + 1] - 1, y + 31, active ? Theme.ACCENT_DARK : hover ? Theme.ROW_HOVER : Theme.ROW);
			g.drawString(font, c.label(i), edges[i] + 5, y + 20, active || hover ? Theme.TEXT : Theme.MUTED, false);
		}
	}

	private void renderSettingRow(GuiGraphics g, Row row, int mx, int my, int cx, int cw) {
		int x = cx + 14, w = cw - 20;
		g.fill(x, row.y, x + w, row.y + row.h, 0xFF191416);
		g.drawString(font, row.setting.name, x + 8, row.y + 6, Theme.TEXT, false);
		if (row.setting instanceof ChoiceSetting<?> c) {
			renderChoice(g, c, mx, my, x + 6, row.y);
		} else if (row.setting instanceof BoolSetting b) {
			Theme.toggle(g, x + w - 26, row.y + 5, animate(b, b.get()));
		} else if (row.setting instanceof SliderSetting s) {
			int bx = x + w - 118, bw = 90;
			g.fill(bx, row.y + 9, bx + bw, row.y + 11, 0xFF3A3033);
			int fillW = (int) (bw * s.progress());
			g.fill(bx, row.y + 9, bx + fillW, row.y + 11, Theme.ACCENT);
			Theme.rect(g, bx + fillW - 3, row.y + 6, bx + fillW + 3, row.y + 14, Theme.TEXT);
			g.drawString(font, s.display(), bx + bw + 6, row.y + 6, Theme.ACCENT_LIGHT, false);
		}
	}

	@Override
	public boolean mouseClicked(MouseButtonEvent event, boolean doubleClick) {
		double mx = event.x(), my = event.y();
		int x = px(), y = py();
		int cy = y + HEADER + 8;
		for (Category c : Category.values()) {
			if (Theme.inside(mx, my, x + 6, cy, SIDEBAR - 12, 22)) {
				selected = c;
				scroll = 0;
				return true;
			}
			cy += 26;
		}
		if (Theme.inside(mx, my, x + 6, y + H - 32, SIDEBAR - 12, 22)) {
			minecraft.setScreen(new HudEditorScreen(this));
			return true;
		}
		if (!Theme.inside(mx, my, contentX(), contentY(), contentW(), contentH())) return super.mouseClicked(event, doubleClick);
		int cx = contentX(), cw = contentW();
		for (Row row : rows()) {
			if (!Theme.inside(mx, my, cx, row.y, cw, row.h)) continue;
			if (row.more) {
				if (!expanded.remove(row.module.id)) expanded.add(row.module.id);
				return true;
			}
			if (row.setting == null) return clickModule(row.module, mx, event.button(), cx, cw);
			if (row.setting instanceof ChoiceSetting<?> c) {
				int[] edges = choiceEdges(c, cx + 14 + 6);
				for (int i = 0; i < c.options().length; i++) {
					if (mx >= edges[i] && mx < edges[i + 1] && my >= row.y + 17 && my < row.y + 31) c.select(i);
				}
				Config.save();
			} else if (row.setting instanceof BoolSetting b) {
				b.toggle();
				Config.save();
			} else if (row.setting instanceof SliderSetting s) {
				dragging = s;
				dragX = cx + 14 + cw - 20 - 118;
				dragW = 90;
				s.setFromProgress((mx - dragX) / dragW);
			}
			return true;
		}
		return super.mouseClicked(event, doubleClick);
	}

	private boolean clickModule(Module m, double mx, int button, int cx, int cw) {
		boolean onArrow = mx >= cx + cw - 50 && mx < cx + cw - 34;
		if ((button == 1 || onArrow) && !m.settings.isEmpty()) {
			if (!expanded.remove(m.id)) expanded.add(m.id);
		} else if (button == 0) {
			m.toggle();
			Config.save();
		}
		return true;
	}

	@Override
	public boolean mouseDragged(MouseButtonEvent event, double dx, double dy) {
		if (dragging != null) {
			dragging.setFromProgress((event.x() - dragX) / dragW);
			return true;
		}
		return super.mouseDragged(event, dx, dy);
	}

	@Override
	public boolean mouseReleased(MouseButtonEvent event) {
		if (dragging != null) {
			dragging = null;
			Config.save();
			return true;
		}
		return super.mouseReleased(event);
	}

	@Override
	public boolean mouseScrolled(double mx, double my, double h, double v) {
		List<Row> rows = rows();
		if (rows.isEmpty()) return true;
		Row last = rows.get(rows.size() - 1);
		int total = (int) (last.y + last.h + scroll - contentY());
		double max = Math.max(0, total - contentH());
		scroll = Math.max(0, Math.min(max, scroll - v * 16));
		return true;
	}

	@Override
	public boolean keyPressed(KeyEvent event) {
		if (event.key() == GLFW.GLFW_KEY_RIGHT_SHIFT) {
			onClose();
			return true;
		}
		return super.keyPressed(event);
	}

	@Override
	public void onClose() {
		Config.save();
		super.onClose();
	}

	@Override
	public boolean isPauseScreen() {
		return false;
	}
}
