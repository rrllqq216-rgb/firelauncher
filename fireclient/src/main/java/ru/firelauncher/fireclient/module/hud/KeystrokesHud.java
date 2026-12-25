package ru.firelauncher.fireclient.module.hud;

import net.minecraft.client.KeyMapping;
import net.minecraft.client.Options;
import net.minecraft.client.gui.GuiGraphics;
import ru.firelauncher.fireclient.gui.Theme;
import ru.firelauncher.fireclient.module.setting.BoolSetting;

public class KeystrokesHud extends HudModule {
	private static final int KEY = 22;
	private static final int GAP = 2;
	private final BoolSetting mouse = add(new BoolSetting("mouse", "Кнопки мыши", true));
	private final BoolSetting space = add(new BoolSetting("space", "Пробел", true));

	public KeystrokesHud() {
		super("keystrokes", "Нажатия клавиш", "Показывает WASD, мышь и пробел", false, 4, 80);
		background.set(false);
	}

	@Override
	public int width() {
		return KEY * 3 + GAP * 2;
	}

	@Override
	public int height() {
		int h = KEY * 2 + GAP;
		if (mouse.get()) h += KEY + GAP;
		if (space.get()) h += 12 + GAP;
		return h;
	}

	@Override
	protected void draw(GuiGraphics g, int x, int y) {
		Options o = mc().options;
		key(g, x + KEY + GAP, y, KEY, KEY, "W", o.keyUp);
		int row = y + KEY + GAP;
		key(g, x, row, KEY, KEY, "A", o.keyLeft);
		key(g, x + KEY + GAP, row, KEY, KEY, "S", o.keyDown);
		key(g, x + (KEY + GAP) * 2, row, KEY, KEY, "D", o.keyRight);
		row += KEY + GAP;
		if (mouse.get()) {
			int half = (width() - GAP) / 2;
			key(g, x, row, half, KEY, "ЛКМ " + CpsTracker.left(), o.keyAttack);
			key(g, x + half + GAP, row, half, KEY, "ПКМ " + CpsTracker.right(), o.keyUse);
			row += KEY + GAP;
		}
		if (space.get()) key(g, x, row, width(), 12, "▬▬", o.keyJump);
	}

	private void key(GuiGraphics g, int x, int y, int w, int h, String text, KeyMapping mapping) {
		boolean down = mapping.isDown();
		g.fill(x, y, x + w, y + h, down ? Theme.ACCENT_SOFT : Theme.HUD_BG);
		if (down) g.fill(x, y + h - 1, x + w, y + h, Theme.ACCENT);
		g.drawCenteredString(mc().font, text, x + w / 2, y + (h - 8) / 2, down ? Theme.ACCENT_LIGHT : Theme.TEXT);
	}
}
