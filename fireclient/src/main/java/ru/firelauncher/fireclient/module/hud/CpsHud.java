package ru.firelauncher.fireclient.module.hud;

import ru.firelauncher.fireclient.module.setting.BoolSetting;

public class CpsHud extends TextHud {
	private final BoolSetting showRight = add(new BoolSetting("right", "Показывать ПКМ", true));

	public CpsHud() {
		super("cps", "CPS", "Клики в секунду", false, 4, 58);
	}

	@Override
	protected String label() {
		return "CPS";
	}

	@Override
	protected String value() {
		return showRight.get() ? CpsTracker.left() + " | " + CpsTracker.right() : String.valueOf(CpsTracker.left());
	}
}
