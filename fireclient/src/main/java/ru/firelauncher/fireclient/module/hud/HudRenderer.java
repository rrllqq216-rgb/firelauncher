package ru.firelauncher.fireclient.module.hud;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import ru.firelauncher.fireclient.gui.HudEditorScreen;
import ru.firelauncher.fireclient.module.Modules;

public final class HudRenderer {
	private HudRenderer() {}

	public static void render(GuiGraphics g) {
		Minecraft mc = Minecraft.getInstance();
		if (mc.options.hideGui || mc.player == null || mc.screen instanceof HudEditorScreen) return;
		for (HudModule hud : Modules.hud()) if (hud.isEnabled()) hud.render(g);
	}
}
