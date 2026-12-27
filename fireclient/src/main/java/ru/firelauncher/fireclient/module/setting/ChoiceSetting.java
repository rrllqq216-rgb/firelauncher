package ru.firelauncher.fireclient.module.setting;

import com.google.gson.JsonObject;

import java.util.function.Function;

public class ChoiceSetting<E extends Enum<E>> extends Setting<E> {
	private final E[] options;
	private final Function<E, String> label;

	public ChoiceSetting(String id, String name, E value, E[] options, Function<E, String> label) {
		super(id, name, value);
		this.options = options;
		this.label = label;
	}

	public E[] options() {
		return options;
	}

	public String label(int index) {
		return label.apply(options[index]);
	}

	public void select(int index) {
		set(options[index]);
	}

	@Override
	public void write(JsonObject o) {
		o.addProperty(id, value.name());
	}

	@Override
	public void read(JsonObject o) {
		String stored = o.get(id).getAsString();
		for (E option : options) if (option.name().equals(stored)) value = option;
	}
}
