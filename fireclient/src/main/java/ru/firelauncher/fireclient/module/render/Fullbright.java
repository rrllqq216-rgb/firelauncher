package ru.firelauncher.fireclient.module.render;

import ru.firelauncher.fireclient.module.Category;
import ru.firelauncher.fireclient.module.Module;
import ru.firelauncher.fireclient.module.setting.SliderSetting;

public class Fullbright extends Module {
	public final SliderSetting brightness = add(new SliderSetting("brightness", "Яркость", 10, 1, 16, 1));

	public Fullbright() {
		super("fullbright", "Fullbright", "Полная яркость в пещерах и ночью", Category.VISUAL, false);
	}
}
