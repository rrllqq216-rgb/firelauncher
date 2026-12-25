package ru.firelauncher.fireclient.module.hud;

import com.google.gson.JsonObject;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import ru.firelauncher.fireclient.gui.Theme;
import ru.firelauncher.fireclient.module.Category;
import ru.firelauncher.fireclient.module.Module;
import ru.firelauncher.fireclient.module.setting.BoolSetting;

public abstract class HudModule extends Module {
	public int x;
	public int y;
	public final BoolSetting background = add(new BoolSetting("background", "Фон", true));

	protected HudModule(String id, String name, String description, boolean enabled, int x, int y) {
		super(id, name, description, Category.HUD, enabled);
		this.x = x;
		this.y = y;
	}

	public abstract int width();

	public abstract int height();

	protected abstract void draw(GuiGraphics g, int x, int y);

	public void clampToScreen(GuiGraphics g) {
		x = Math.max(0, Math.min(x, g.guiWidth() - width()));
		y = Math.max(0, Math.min(y, g.guiHeight() - height()));
	}

	public void render(GuiGraphics g) {
		clampToScreen(g);
		if (background.get()) g.fill(x, y, x + width(), y + height(), Theme.HUD_BG);
		draw(g, x, y);
	}

	protected static Minecraft mc() {
		return Minecraft.getInstance();
	}

	@Override
	public JsonObject save() {
		JsonObject o = super.save();
		o.addProperty("x", x);
		o.addProperty("y", y);
		return o;
	}

	@Override
	public void load(JsonObject o) {
		super.load(o);
		if (o.has("x")) x = o.get("x").getAsInt();
		if (o.has("y")) y = o.get("y").getAsInt();
	}
}
