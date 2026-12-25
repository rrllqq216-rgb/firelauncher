package ru.firelauncher.fireclient.module.render;

import net.minecraft.client.Minecraft;
import ru.firelauncher.fireclient.FireClient;
import ru.firelauncher.fireclient.module.Category;
import ru.firelauncher.fireclient.module.Module;
import ru.firelauncher.fireclient.module.setting.BoolSetting;
import ru.firelauncher.fireclient.module.setting.SliderSetting;

public class Zoom extends Module {
	private final SliderSetting factor = add(new SliderSetting("factor", "Приближение", 4, 2, 15, 0.5));
	private final BoolSetting smooth = add(new BoolSetting("smooth", "Плавный зум", true));
	private final BoolSetting scroll = add(new BoolSetting("scroll", "Колесо меняет степень", true));
	private final BoolSetting cinematic = add(new BoolSetting("cinematic", "Плавная камера", false));

	private double target = -1;
	private double current = 1;
	private long lastFrame;
	private boolean wasZooming;
	private boolean prevSmoothCamera;

	public Zoom() {
		super("zoom", "Зум", "Приближение по клавише C (меняется в управлении)", Category.VISUAL, true);
	}

	public boolean isZooming() {
		Minecraft mc = Minecraft.getInstance();
		return isEnabled() && mc.screen == null && FireClient.zoomKey != null && FireClient.zoomKey.isDown();
	}

	public float modifyFov(float fov) {
		long now = System.nanoTime();
		double dt = lastFrame == 0 ? 0 : Math.min(0.1, (now - lastFrame) / 1e9);
		lastFrame = now;
		double goal = isZooming() ? (target > 0 ? target : factor.get()) : 1;
		current = smooth.get() ? current + (goal - current) * (1 - Math.exp(-dt * 14)) : goal;
		return (float) (fov / current);
	}

	public boolean onScroll(double amount) {
		if (!isZooming() || !scroll.get() || amount == 0) return false;
		double base = target > 0 ? target : factor.get();
		target = Math.max(1.5, Math.min(50, base * (amount > 0 ? 1.25 : 0.8)));
		return true;
	}

	@Override
	public void onTick(Minecraft mc) {
		boolean zooming = isZooming();
		if (zooming && !wasZooming && cinematic.get()) {
			prevSmoothCamera = mc.options.smoothCamera;
			mc.options.smoothCamera = true;
		}
		if (!zooming && wasZooming) {
			target = -1;
			if (cinematic.get()) mc.options.smoothCamera = prevSmoothCamera;
		}
		wasZooming = zooming;
	}
}
