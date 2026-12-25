package ru.firelauncher.fireclient.gui;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;
import ru.firelauncher.fireclient.config.Config;
import ru.firelauncher.fireclient.module.Modules;
import ru.firelauncher.fireclient.module.hud.HudModule;

import java.util.List;

public class HudEditorScreen extends Screen {
	private static final int SNAP = 4;
	private final Screen parent;
	private HudModule dragging;
	private int offsetX, offsetY;

	public HudEditorScreen(Screen parent) {
		super(Component.literal("Редактор HUD"));
		this.parent = parent;
	}

	private List<HudModule> enabled() {
		return Modules.hud().stream().filter(HudModule::isEnabled).toList();
	}

	@Override
	public void renderBackground(GuiGraphics g, int mouseX, int mouseY, float delta) {
		g.fill(0, 0, width, height, 0x55000000);
		for (int gx = 0; gx < width; gx += 20) g.fill(gx, 0, gx + 1, height, 0x12FFFFFF);
		for (int gy = 0; gy < height; gy += 20) g.fill(0, gy, width, gy + 1, 0x12FFFFFF);
		g.fill(width / 2, 0, width / 2 + 1, height, 0x30FF6A1A);
		g.fill(0, height / 2, width, height / 2 + 1, 0x30FF6A1A);
	}

	@Override
	public void render(GuiGraphics g, int mouseX, int mouseY, float delta) {
		super.render(g, mouseX, mouseY, delta);
		for (HudModule hud : enabled()) {
			hud.render(g);
			boolean active = hud == dragging || Theme.inside(mouseX, mouseY, hud.x, hud.y, hud.width(), hud.height());
			g.renderOutline(hud.x - 1, hud.y - 1, hud.width() + 2, hud.height() + 2, active ? Theme.ACCENT : 0x80FFFFFF);
			if (active) g.drawString(font, hud.name, hud.x, Math.max(0, hud.y - 10), Theme.ACCENT_LIGHT, true);
		}
		String hint = "Перетаскивайте элементы мышью • ESC — назад";
		int w = font.width(hint) + 16;
		Theme.rect(g, (width - w) / 2, height - 28, (width + w) / 2, height - 10, Theme.PANEL);
		g.drawCenteredString(font, hint, width / 2, height - 23, Theme.TEXT);
	}

	@Override
	public boolean mouseClicked(MouseButtonEvent event, boolean doubleClick) {
		List<HudModule> list = enabled();
		for (int i = list.size() - 1; i >= 0; i--) {
			HudModule hud = list.get(i);
			if (Theme.inside(event.x(), event.y(), hud.x, hud.y, hud.width(), hud.height())) {
				dragging = hud;
				offsetX = (int) event.x() - hud.x;
				offsetY = (int) event.y() - hud.y;
				return true;
			}
		}
		return super.mouseClicked(event, doubleClick);
	}

	@Override
	public boolean mouseDragged(MouseButtonEvent event, double dx, double dy) {
		if (dragging == null) return super.mouseDragged(event, dx, dy);
		int nx = (int) event.x() - offsetX;
		int ny = (int) event.y() - offsetY;
		int w = dragging.width(), h = dragging.height();
		if (Math.abs(nx) < SNAP) nx = 0;
		if (Math.abs(ny) < SNAP) ny = 0;
		if (Math.abs(nx + w - width) < SNAP) nx = width - w;
		if (Math.abs(ny + h - height) < SNAP) ny = height - h;
		if (Math.abs(nx + w / 2 - width / 2) < SNAP) nx = width / 2 - w / 2;
		dragging.x = Math.max(0, Math.min(nx, width - w));
		dragging.y = Math.max(0, Math.min(ny, height - h));
		return true;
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
	public void onClose() {
		Config.save();
		minecraft.setScreen(parent);
	}

	@Override
	public boolean isPauseScreen() {
		return false;
	}
}
