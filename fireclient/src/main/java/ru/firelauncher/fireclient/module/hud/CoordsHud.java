package ru.firelauncher.fireclient.module.hud;

import net.minecraft.world.entity.player.Player;
import ru.firelauncher.fireclient.module.setting.BoolSetting;

public class CoordsHud extends TextHud {
	private final BoolSetting direction = add(new BoolSetting("direction", "Сторона света", true));

	public CoordsHud() {
		super("coords", "Координаты", "Текущие X Y Z и направление взгляда", true, 4, 22);
	}

	@Override
	protected String label() {
		return "XYZ";
	}

	@Override
	protected String value() {
		Player p = mc().player;
		if (p == null) return "0 0 0";
		String text = p.getBlockX() + " " + p.getBlockY() + " " + p.getBlockZ();
		if (!direction.get()) return text;
		String dir = switch (p.getDirection()) {
			case NORTH -> "С";
			case SOUTH -> "Ю";
			case EAST -> "В";
			case WEST -> "З";
			default -> "";
		};
		return text + " [" + dir + "]";
	}
}
