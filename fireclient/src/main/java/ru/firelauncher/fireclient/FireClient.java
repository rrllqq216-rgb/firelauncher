package ru.firelauncher.fireclient;

import com.mojang.blaze3d.platform.InputConstants;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLifecycleEvents;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.resources.Identifier;
import org.lwjgl.glfw.GLFW;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import ru.firelauncher.fireclient.config.Config;
import ru.firelauncher.fireclient.gui.ClickGuiScreen;
import ru.firelauncher.fireclient.module.Module;
import ru.firelauncher.fireclient.module.Modules;
import ru.firelauncher.fireclient.module.hud.HudRenderer;

public class FireClient implements ClientModInitializer {
	public static final String MOD_ID = "fireclient";
	public static final Logger LOG = LoggerFactory.getLogger("FireClient");
	public static KeyMapping menuKey;
	public static KeyMapping zoomKey;

	public static Identifier id(String path) {
		return Identifier.fromNamespaceAndPath(MOD_ID, path);
	}

	@Override
	public void onInitializeClient() {
		Modules.init();
		Config.load();

		KeyMapping.Category category = KeyMapping.Category.register(id("main"));
		menuKey = KeyBindingHelper.registerKeyBinding(new KeyMapping("key.fireclient.menu", InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_RIGHT_SHIFT, category));
		zoomKey = KeyBindingHelper.registerKeyBinding(new KeyMapping("key.fireclient.zoom", InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_C, category));

		ClientLifecycleEvents.CLIENT_STARTED.register(client -> {
			for (Module m : Modules.all()) if (m.isEnabled()) m.onEnable();
		});
		ClientLifecycleEvents.CLIENT_STOPPING.register(client -> Config.save());
		ClientTickEvents.END_CLIENT_TICK.register(this::onTick);
		HudElementRegistry.addLast(id("hud"), (graphics, tick) -> HudRenderer.render(graphics));
		LOG.info("FireClient loaded");
	}

	private void onTick(Minecraft mc) {
		while (menuKey.consumeClick()) {
			if (mc.screen == null && mc.player != null) mc.setScreen(new ClickGuiScreen());
		}
		for (Module m : Modules.all()) if (m.isEnabled()) m.onTick(mc);
	}
}
