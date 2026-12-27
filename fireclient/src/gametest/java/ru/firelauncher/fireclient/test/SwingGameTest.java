package ru.firelauncher.fireclient.test;

import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestSingleplayerContext;
import net.fabricmc.loader.api.FabricLoader;
import org.lwjgl.glfw.GLFW;
import ru.firelauncher.fireclient.gui.ClickGuiScreen;
import ru.firelauncher.fireclient.module.Modules;
import ru.firelauncher.fireclient.module.render.SwingStyles.Style;
import ru.firelauncher.fireclient.module.setting.ChoiceSetting;
import ru.firelauncher.fireclient.module.setting.SliderSetting;

import java.io.IOException;
import java.nio.file.Files;

@SuppressWarnings("UnstableApiUsage")
public class SwingGameTest implements FabricClientGameTest {
	@Override
	public void runTest(ClientGameTestContext context) {
		context.getInput().resizeWindow(1280, 720);
		context.runOnClient(mc -> {
			mc.options.guiScale().set(2);
			mc.resizeDisplay();
		});
		try (TestSingleplayerContext world = context.worldBuilder().create()) {
			world.getServer().runCommand("time set noon");
			world.getClientWorld().waitForChunksRender();
			context.waitTicks(20);
			menu(context);
			swings(context, world);
		}
	}

	private void menu(ClientGameTestContext context) {
		context.setScreen(ClickGuiScreen::new);
		context.waitTicks(10);
		int scale = 2;
		int px = context.computeOnClient(mc -> (mc.getWindow().getGuiScaledWidth() - 440) / 2);
		int py = context.computeOnClient(mc -> (mc.getWindow().getGuiScaledHeight() - 280) / 2);
		click(context, scale, px + 30, py + 34 + 8 + 26 + 11); // category "Визуал"
		context.takeScreenshot("menu-1-collapsed");
		check(!Modules.SWING.isEnabled(), "module must be off by default");
		click(context, scale, px + 160, py + 42 + 12);
		check(Modules.SWING.isEnabled(), "click on the module row enables it");

		// Second button ("Боком") in the swords and axes rows.
		int side = context.computeOnClient(mc -> px + 142 + mc.font.width(Style.VANILLA.title) + 10 + (mc.font.width(Style.SIDE.title) + 10) / 2);
		click(context, scale, side, py + 76 + 24);
		click(context, scale, side, py + 112 + 24);
		check(style(0) == Style.SIDE && style(1) == Style.SIDE, "buttons select the style: " + style(0) + " " + style(1));
		context.takeScreenshot("menu-2-side-sliders");
		click(context, scale, px + 306 + 89, py + 148 + 10); // right end of the size slider
		check(slider(2).get() > 1.4, "size slider reacts to the mouse: " + slider(2).get());
		slider(2).set(1.0);
		click(context, scale, px + 260, py + 264); // "Остальные предметы"
		context.takeScreenshot("menu-3-expanded");
		context.setScreen(() -> null);
		context.waitTicks(5);
		try {
			String config = Files.readString(FabricLoader.getInstance().getConfigDir().resolve("fireclient.json"));
			check(config.contains("\"swords\": \"SIDE\""), "choice is saved");
		} catch (IOException e) {
			throw new AssertionError(e);
		}
	}

	private void swings(ClientGameTestContext context, TestSingleplayerContext world) {
		for (Style style : Style.values()) {
			select(0, style);
			shoot(context, world, "diamond_sword", "sword-" + style.ordinal() + "-" + style.name().toLowerCase(), 2, 3, 4, 5);
		}
		select(0, Style.SIDE);
		context.waitTicks(30);
		context.takeScreenshot("side-0-idle");
		slider(2).set(0.7);
		slider(4).set(-0.5);
		slider(5).set(0.5);
		context.waitTicks(10);
		context.takeScreenshot("side-1-small-left-higher");
		slider(2).set(1.0);
		slider(4).set(0.0);
		slider(5).set(0.0);
		slider(3).set(0.5);
		shoot(context, world, "diamond_sword", "side-2-slow", 2, 4, 7, 10);
		slider(3).set(1.0);
		select(1, Style.SIDE);
		shoot(context, world, "diamond_axe", "axe-side", 2, 4);
		for (int i = 7; i < Modules.SWING.settings.size(); i++) select(i, Style.SIDE);
		shoot(context, world, "diamond_pickaxe", "pickaxe-side", 4);
		shoot(context, world, "iron_spear", "spear-side", 4);
		shoot(context, world, "trident", "trident-side", 4);
		shoot(context, world, "dirt", "dirt-side", 4);
		context.runOnClient(mc -> Modules.SWING.setEnabled(false));
		shoot(context, world, "diamond_sword", "disabled-sword", 2, 3, 4, 5);
	}

	private void shoot(ClientGameTestContext context, TestSingleplayerContext world, String item, String name, int... ticks) {
		world.getServer().runCommand("item replace entity @a weapon.mainhand with minecraft:" + item);
		context.runOnClient(mc -> {
			mc.player.setXRot(0);
			mc.gui.getChat().clearMessages(true);
		});
		context.waitTicks(30);
		for (int t : ticks) {
			context.getInput().pressMouse(GLFW.GLFW_MOUSE_BUTTON_LEFT);
			context.waitTicks(t);
			context.takeScreenshot(name + "-t" + t);
			context.waitTicks(30);
		}
	}

	@SuppressWarnings("unchecked")
	private static ChoiceSetting<Style> choice(int index) {
		return (ChoiceSetting<Style>) Modules.SWING.settings.get(index);
	}

	private static Style style(int index) {
		return choice(index).get();
	}

	private static SliderSetting slider(int index) {
		return (SliderSetting) Modules.SWING.settings.get(index);
	}

	private static void select(int index, Style style) {
		choice(index).select(style.ordinal());
	}

	private static void click(ClientGameTestContext context, int scale, int x, int y) {
		context.getInput().setCursorPos(x * scale, y * scale);
		context.waitTick();
		context.getInput().pressMouse(GLFW.GLFW_MOUSE_BUTTON_LEFT);
		context.waitTicks(10);
	}

	private static void check(boolean ok, String message) {
		if (!ok) throw new AssertionError(message);
	}
}
