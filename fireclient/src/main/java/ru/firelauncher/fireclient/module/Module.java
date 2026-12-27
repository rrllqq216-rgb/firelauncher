package ru.firelauncher.fireclient.module;

import com.google.gson.JsonObject;
import net.minecraft.client.Minecraft;
import ru.firelauncher.fireclient.module.setting.Setting;

import java.util.ArrayList;
import java.util.List;

public abstract class Module {
	public final String id;
	public final String name;
	public final String description;
	public final Category category;
	public final List<Setting<?>> settings = new ArrayList<>();
	private boolean enabled;

	protected Module(String id, String name, String description, Category category, boolean enabledByDefault) {
		this.id = id;
		this.name = name;
		this.description = description;
		this.category = category;
		this.enabled = enabledByDefault;
	}

	protected <S extends Setting<?>> S add(S setting) {
		setting.owner = this;
		settings.add(setting);
		return setting;
	}

	/** Settings shown in the menu without expanding the module. */
	public int pinnedSettings() {
		return 0;
	}

	public boolean isEnabled() {
		return enabled;
	}

	public void setEnabled(boolean value) {
		if (value == enabled) return;
		enabled = value;
		if (value) onEnable(); else onDisable();
	}

	public void toggle() {
		setEnabled(!enabled);
	}

	public void onEnable() {}

	public void onDisable() {}

	public void onTick(Minecraft mc) {}

	public void onSettingChanged() {}

	public JsonObject save() {
		JsonObject o = new JsonObject();
		o.addProperty("enabled", enabled);
		JsonObject s = new JsonObject();
		for (Setting<?> setting : settings) setting.write(s);
		o.add("settings", s);
		return o;
	}

	public void load(JsonObject o) {
		if (o.has("enabled")) enabled = o.get("enabled").getAsBoolean();
		if (o.has("settings")) {
			JsonObject s = o.getAsJsonObject("settings");
			for (Setting<?> setting : settings) if (s.has(setting.id)) setting.read(s);
		}
	}
}
