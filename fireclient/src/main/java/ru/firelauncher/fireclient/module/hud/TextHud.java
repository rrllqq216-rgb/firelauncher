package ru.firelauncher.fireclient.module.hud;

import net.minecraft.client.gui.GuiGraphics;
import ru.firelauncher.fireclient.gui.Theme;

public abstract class TextHud extends HudModule {
	protected TextHud(String id, String name, String description, boolean enabled, int x, int y) {
		super(id, name, description, enabled, x, y);
	}

	protected abstract String label();

	protected abstract String value();

	@Override
	public int width() {
		return mc().font.width(label() + " " + value()) + 8;
	}

	@Override
	public int height() {
		return 15;
	}

	@Override
	protected void draw(GuiGraphics g, int x, int y) {
		String label = label() + " ";
		g.drawString(mc().font, label, x + 4, y + 4, Theme.ACCENT, true);
		g.drawString(mc().font, value(), x + 4 + mc().font.width(label), y + 4, Theme.TEXT, true);
	}
}
