package ru.firelauncher.fireclient.module.hud;

import net.minecraft.client.multiplayer.ClientPacketListener;
import net.minecraft.client.multiplayer.PlayerInfo;

public class PingHud extends TextHud {
	public PingHud() {
		super("ping", "Пинг", "Задержка до сервера", true, 4, 40);
	}

	@Override
	protected String label() {
		return "Ping";
	}

	@Override
	protected String value() {
		ClientPacketListener conn = mc().getConnection();
		if (conn == null || mc().player == null) return "0 ms";
		PlayerInfo info = conn.getPlayerInfo(mc().player.getUUID());
		return (info == null ? 0 : info.getLatency()) + " ms";
	}
}
