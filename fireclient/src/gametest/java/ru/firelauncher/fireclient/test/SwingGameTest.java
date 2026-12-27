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

		// Second button ("Боком") in the swords and axes rows, right to left from the edge of the row.
		int side = context.computeOnClient(mc -> {
			int edge = px + 421;
			for (Style s : new Style[] {Style.SPIN, Style.FORWARD}) edge -= mc.font.width(s.title) + 10;
			return edge - (mc.font.width(Style.SIDE.title) + 10) / 2;
		});
		click(context, scale, side, py + 76 + 10);
		click(context, scale, side, py + 98 + 10);
		check(style(0) == Style.SIDE && style(1) == Style.SIDE, "buttons select the style: " + style(0) + " " + style(1));
		click(context, scale, px + 260, py + 120 + 10); // "Остальные предметы"
		context.takeScreenshot("menu-2-expanded");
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
		select(1, Style.SPIN);
		shoot(context, world, "diamond_axe", "axe-spin", 2, 3, 4, 5);
		for (int i = 2; i < Modules.SWING.settings.size(); i++) select(i, Style.SIDE);
		shoot(context, world, "diamond_pickaxe", "pickaxe-side", 3);
		shoot(context, world, "iron_spear", "spear-side", 3);
		shoot(context, world, "trident", "trident-side", 3);
		shoot(context, world, "dirt", "dirt-side", 3);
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
