package ru.firelauncher.fireclient.module.misc;

import com.google.gson.JsonObject;
import net.minecraft.client.CloudStatus;
import net.minecraft.client.Minecraft;
import net.minecraft.client.Options;
import net.minecraft.server.level.ParticleStatus;
import ru.firelauncher.fireclient.module.Category;
import ru.firelauncher.fireclient.module.Module;
import ru.firelauncher.fireclient.module.setting.BoolSetting;

public class Performance extends Module {
	private final BoolSetting particles = add(new BoolSetting("particles", "Минимум частиц", true));
	private final BoolSetting clouds = add(new BoolSetting("clouds", "Без облаков", true));
	private final BoolSetting shadows = add(new BoolSetting("shadows", "Без теней сущностей", true));
	private final BoolSetting biomeBlend = add(new BoolSetting("biome_blend", "Без смешивания биомов", true));
	private final BoolSetting entityDistance = add(new BoolSetting("entity_distance", "Ближняя прорисовка сущностей", false));

	private JsonObject original;

	public Performance() {
		super("performance", "Буст FPS", "Настройки графики для слабых ПК, вернутся при выключении", Category.PERFORMANCE, false);
	}

	@Override
	public void onEnable() {
		Options o = Minecraft.getInstance().options;
		if (original == null) {
			original = new JsonObject();
			original.addProperty("particles", o.particles().get().name());
			original.addProperty("clouds", o.cloudStatus().get().name());
			original.addProperty("shadows", o.entityShadows().get());
			original.addProperty("biome_blend", o.biomeBlendRadius().get());
			original.addProperty("entity_distance", o.entityDistanceScaling().get());
		}
		if (particles.get()) o.particles().set(ParticleStatus.MINIMAL);
		if (clouds.get()) o.cloudStatus().set(CloudStatus.OFF);
		if (shadows.get()) o.entityShadows().set(false);
		if (biomeBlend.get()) o.biomeBlendRadius().set(0);
		if (entityDistance.get()) o.entityDistanceScaling().set(0.5);
	}

	@Override
	public void onDisable() {
		if (original == null) return;
		Options o = Minecraft.getInstance().options;
		o.particles().set(ParticleStatus.valueOf(original.get("particles").getAsString()));
		o.cloudStatus().set(CloudStatus.valueOf(original.get("clouds").getAsString()));
		o.entityShadows().set(original.get("shadows").getAsBoolean());
		o.biomeBlendRadius().set(original.get("biome_blend").getAsInt());
		o.entityDistanceScaling().set(original.get("entity_distance").getAsDouble());
		original = null;
		Minecraft.getInstance().levelRenderer.allChanged();
	}

	@Override
	public void onSettingChanged() {
		if (!isEnabled()) return;
		onDisable();
		onEnable();
	}

	@Override
	public JsonObject save() {
		JsonObject o = super.save();
		if (original != null) o.add("original", original);
		return o;
	}

	@Override
	public void load(JsonObject o) {
		super.load(o);
		if (o.has("original")) original = o.getAsJsonObject("original");
	}
}
