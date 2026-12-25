package ru.firelauncher.fireclient.module.setting;

import com.google.gson.JsonObject;

public class BoolSetting extends Setting<Boolean> {
	public BoolSetting(String id, String name, boolean value) {
		super(id, name, value);
	}

	public void toggle() {
		set(!value);
	}

	@Override
	public void write(JsonObject o) {
		o.addProperty(id, value);
	}

	@Override
	public void read(JsonObject o) {
		value = o.get(id).getAsBoolean();
	}
}
