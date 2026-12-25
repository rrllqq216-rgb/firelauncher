package ru.firelauncher.fireclient.module.setting;

import com.google.gson.JsonObject;

public class SliderSetting extends Setting<Double> {
	public final double min;
	public final double max;
	public final double step;

	public SliderSetting(String id, String name, double value, double min, double max, double step) {
		super(id, name, value);
		this.min = min;
		this.max = max;
		this.step = step;
	}

	public void setFromProgress(double progress) {
		double raw = min + (max - min) * Math.max(0, Math.min(1, progress));
		set(Math.round(raw / step) * step);
	}

	public double progress() {
		return (value - min) / (max - min);
	}

	public String display() {
		return step >= 1 ? String.valueOf(Math.round(value)) : String.format("%.1f", value);
	}

	@Override
	public void write(JsonObject o) {
		o.addProperty(id, value);
	}

	@Override
	public void read(JsonObject o) {
		value = Math.max(min, Math.min(max, o.get(id).getAsDouble()));
	}
}
