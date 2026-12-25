package ru.firelauncher.fireclient.module;

public enum Category {
	HUD("HUD"),
	VISUAL("Визуал"),
	UTILITY("Утилиты"),
	PERFORMANCE("Оптимизация");

	public final String title;

	Category(String title) {
		this.title = title;
	}
}
