package ru.firelauncher.fireclient.module;

import ru.firelauncher.fireclient.module.hud.ArmorHud;
import ru.firelauncher.fireclient.module.hud.CoordsHud;
import ru.firelauncher.fireclient.module.hud.CpsHud;
import ru.firelauncher.fireclient.module.hud.FpsHud;
import ru.firelauncher.fireclient.module.hud.HudModule;
import ru.firelauncher.fireclient.module.hud.KeystrokesHud;
import ru.firelauncher.fireclient.module.hud.PingHud;
import ru.firelauncher.fireclient.module.misc.Performance;
import ru.firelauncher.fireclient.module.render.Cape;
import ru.firelauncher.fireclient.module.render.Fullbright;
import ru.firelauncher.fireclient.module.render.SwingStyles;
import ru.firelauncher.fireclient.module.render.Zoom;

import java.util.ArrayList;
import java.util.List;

public final class Modules {
	public static FpsHud FPS;
	public static CoordsHud COORDS;
	public static PingHud PING;
	public static CpsHud CPS;
	public static KeystrokesHud KEYSTROKES;
	public static ArmorHud ARMOR;
	public static SwingStyles SWING;
	public static Zoom ZOOM;
	public static Fullbright FULLBRIGHT;
	public static Cape CAPE;
	public static Performance PERFORMANCE;

	private static final List<Module> ALL = new ArrayList<>();
	private static final List<HudModule> HUD = new ArrayList<>();

	private Modules() {}

	public static void init() {
		FPS = reg(new FpsHud());
		COORDS = reg(new CoordsHud());
		PING = reg(new PingHud());
		CPS = reg(new CpsHud());
		KEYSTROKES = reg(new KeystrokesHud());
		ARMOR = reg(new ArmorHud());
		SWING = reg(new SwingStyles());
		ZOOM = reg(new Zoom());
		FULLBRIGHT = reg(new Fullbright());
		CAPE = reg(new Cape());
		PERFORMANCE = reg(new Performance());
	}

	private static <M extends Module> M reg(M module) {
		ALL.add(module);
		if (module instanceof HudModule hud) HUD.add(hud);
		return module;
	}

	public static List<Module> all() {
		return ALL;
	}

	public static List<HudModule> hud() {
		return HUD;
	}

	public static List<Module> byCategory(Category category) {
		return ALL.stream().filter(m -> m.category == category).toList();
	}
}
