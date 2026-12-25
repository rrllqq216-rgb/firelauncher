package ru.firelauncher.fireclient.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.fabricmc.loader.api.FabricLoader;
import ru.firelauncher.fireclient.FireClient;
import ru.firelauncher.fireclient.module.Module;
import ru.firelauncher.fireclient.module.Modules;

import java.nio.file.Files;
import java.nio.file.Path;

public final class Config {
	private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();

	private Config() {}

	private static Path file() {
		return FabricLoader.getInstance().getConfigDir().resolve("fireclient.json");
	}

	public static void load() {
		Path path = file();
		if (!Files.exists(path)) return;
		try {
			JsonObject root = JsonParser.parseString(Files.readString(path)).getAsJsonObject();
			for (Module m : Modules.all()) {
				if (root.has(m.id)) m.load(root.getAsJsonObject(m.id));
			}
		} catch (Exception e) {
			FireClient.LOG.error("Не удалось прочитать конфиг FireClient", e);
		}
	}

	public static void save() {
		JsonObject root = new JsonObject();
		for (Module m : Modules.all()) root.add(m.id, m.save());
		try {
			Files.writeString(file(), GSON.toJson(root));
		} catch (Exception e) {
			FireClient.LOG.error("Не удалось сохранить конфиг FireClient", e);
		}
	}
}
