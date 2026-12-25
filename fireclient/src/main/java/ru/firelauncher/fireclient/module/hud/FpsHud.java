package ru.firelauncher.fireclient.module.hud;

public class FpsHud extends TextHud {
	public FpsHud() {
		super("fps", "FPS", "Счётчик кадров в секунду", true, 4, 4);
	}

	@Override
	protected String label() {
		return "FPS";
	}

	@Override
	protected String value() {
		return String.valueOf(mc().getFps());
	}
}
