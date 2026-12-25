package ru.firelauncher.fireclient.module.hud;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import ru.firelauncher.fireclient.gui.Theme;
import ru.firelauncher.fireclient.module.setting.BoolSetting;

import java.util.ArrayList;
import java.util.List;

public class ArmorHud extends HudModule {
	private static final EquipmentSlot[] SLOTS = {EquipmentSlot.HEAD, EquipmentSlot.CHEST, EquipmentSlot.LEGS, EquipmentSlot.FEET};
	private final BoolSetting hand = add(new BoolSetting("hand", "Предмет в руке", true));
	private final BoolSetting durability = add(new BoolSetting("durability", "Прочность", true));

	public ArmorHud() {
		super("armor", "Броня", "Броня и её прочность", false, 4, 172);
	}

	private List<ItemStack> items() {
		List<ItemStack> list = new ArrayList<>();
		Player p = mc().player;
		if (p == null) return list;
		for (EquipmentSlot slot : SLOTS) list.add(p.getItemBySlot(slot));
		if (hand.get()) list.add(p.getMainHandItem());
		return list;
	}

	@Override
	public int width() {
		return durability.get() ? 48 : 20;
	}

	@Override
	public int height() {
		return (hand.get() ? 5 : 4) * 18 + 2;
	}

	@Override
	protected void draw(GuiGraphics g, int x, int y) {
		int row = y + 2;
		for (ItemStack stack : items()) {
			if (!stack.isEmpty()) {
				g.renderItem(stack, x + 2, row);
				g.renderItemDecorations(mc().font, stack, x + 2, row);
				if (durability.get() && stack.isDamageableItem()) {
					int left = stack.getMaxDamage() - stack.getDamageValue();
					float ratio = left / (float) stack.getMaxDamage();
					int color = ratio > 0.5f ? Theme.TEXT : ratio > 0.2f ? Theme.ACCENT_LIGHT : 0xFFFF3B30;
					g.drawString(mc().font, String.valueOf(left), x + 21, row + 4, color, true);
				}
			}
			row += 18;
		}
	}
}
