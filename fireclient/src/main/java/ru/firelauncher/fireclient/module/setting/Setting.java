package ru.firelauncher.fireclient.module.setting;

import com.google.gson.JsonObject;
import ru.firelauncher.fireclient.module.Module;

public abstract class Setting<T> {
	public final String id;
	public final String name;
	public Module owner;
	protected T value;

	protected Setting(String id, String name, T value) {
		this.id = id;
		this.name = name;
		this.value = value;
	}

	public T get() {
		return value;
	}

	public void set(T newValue) {
		if (newValue.equals(value)) return;
		value = newValue;
		if (owner != null) owner.onSettingChanged();
	}

	public abstract void write(JsonObject o);

	public abstract void read(JsonObject o);
}
