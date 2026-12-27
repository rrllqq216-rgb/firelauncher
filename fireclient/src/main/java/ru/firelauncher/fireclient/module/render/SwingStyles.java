package ru.firelauncher.fireclient.module.render;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import net.minecraft.tags.ItemTags;
import net.minecraft.util.Mth;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import ru.firelauncher.fireclient.module.Category;
import ru.firelauncher.fireclient.module.Module;
import ru.firelauncher.fireclient.module.setting.ChoiceSetting;

/** Changes only how the first person swing looks; damage, speed and reach stay vanilla. */
public class SwingStyles extends Module {
	public enum Style {
		VANILLA("Обычная"), SIDE("Боком"), FORWARD("Прямо"), SPIN("360");

		public final String title;

		Style(String title) {
			this.title = title;
		}
	}

	private final ChoiceSetting<Style> swords = choice("swords", "Мечи");
	private final ChoiceSetting<Style> axes = choice("axes", "Топоры");
	private final ChoiceSetting<Style> pickaxes = choice("pickaxes", "Кирка");
	private final ChoiceSetting<Style> shovels = choice("shovels", "Лопата");
	private final ChoiceSetting<Style> hoes = choice("hoes", "Мотыга");
	private final ChoiceSetting<Style> mace = choice("mace", "Булава");
	private final ChoiceSetting<Style> spears = choice("spears", "Копьё");
	private final ChoiceSetting<Style> trident = choice("trident", "Трезубец");
	private final ChoiceSetting<Style> other = choice("other", "Прочее и блоки");

	public SwingStyles() {
		super("swing", "Анимации удара", "Свой вид удара для каждого оружия", Category.VISUAL, false);
	}

	private ChoiceSetting<Style> choice(String id, String name) {
		return add(new ChoiceSetting<>(id, name, Style.VANILLA, Style.values(), s -> s.title));
	}

	@Override
	public int pinnedSettings() {
		return 2;
	}

	private Style styleFor(ItemStack stack) {
		if (stack.is(ItemTags.SWORDS)) return swords.get();
		if (stack.is(ItemTags.AXES)) return axes.get();
		if (stack.is(ItemTags.PICKAXES)) return pickaxes.get();
		if (stack.is(ItemTags.SHOVELS)) return shovels.get();
		if (stack.is(ItemTags.HOES)) return hoes.get();
		if (stack.is(ItemTags.SPEARS)) return spears.get();
		if (stack.is(Items.MACE)) return mace.get();
		if (stack.is(Items.TRIDENT)) return trident.get();
		return other.get();
	}

	/** Returns false when the vanilla animation must play. */
	public boolean apply(ItemStack stack, PoseStack pose, float progress, int direction, float equip) {
		if (!isEnabled()) return false;
		Style style = styleFor(stack);
		if (style == Style.VANILLA) return false;
		if (progress <= 0) return true;

		// Vanilla lowers the weapon during the attack cooldown, which would hide the swing.
		float keepUp = Math.min(1, Math.min(progress * 6, (1 - progress) * 3));
		pose.translate(0, equip * 0.6f * keepUp, 0);

		float swing = Mth.sin(progress * Mth.PI);
		float fast = Mth.sin(Mth.sqrt(progress) * Mth.PI);
		switch (style) {
			case SIDE -> {
				pose.translate(direction * -0.7f * fast, 0.22f * swing, -0.1f * swing);
				pose.mulPose(Axis.YP.rotationDegrees(direction * 20 * fast));
				pose.mulPose(Axis.ZP.rotationDegrees(direction * 85 * fast));
				pose.mulPose(Axis.XP.rotationDegrees(-20 * fast));
			}
			case FORWARD -> {
				// The blade levels out quickly, then lunges away from the camera and back.
				float aim = Math.min(1, Math.min(progress * 5, (1 - progress) * 3));
				pose.translate(direction * -0.5f * aim, 0.24f * aim, -0.95f * swing);
				pose.mulPose(Axis.YP.rotationDegrees(direction * 12 * aim));
				pose.mulPose(Axis.XP.rotationDegrees(-80 * aim));
			}
			case SPIN -> {
				float turn = progress * progress * (3 - 2 * progress);
				pose.translate(direction * -0.22f * swing, 0.22f * swing, -0.12f * swing);
				// Turn around the middle of the weapon, not the hand, so it stays on screen.
				pose.translate(0, 0.12f, 0);
				pose.mulPose(Axis.ZP.rotationDegrees(direction * 360 * turn));
				pose.translate(0, -0.12f, 0);
			}
			default -> {}
		}
		return true;
	}
}
