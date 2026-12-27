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
import ru.firelauncher.fireclient.module.setting.SliderSetting;

/** Changes only how the first person swing looks; damage, speed and reach stay vanilla. */
public class SwingStyles extends Module {
	public enum Style {
		VANILLA("Обычная"), SIDE("Боком"), FORWARD("Прямо"), SPIN("360"), REALISTIC("Реалистичный");

		public final String title;

		Style(String title) {
			this.title = title;
		}
	}

	private final ChoiceSetting<Style> swords = choice("swords", "Мечи");
	private final ChoiceSetting<Style> axes = choice("axes", "Топоры");
	private final SliderSetting size = add(new SliderSetting("side_size", "Боком: размер", 1, 0.5, 1.5, 0.1));
	private final SliderSetting speed = add(new SliderSetting("side_speed", "Боком: скорость", 1, 0.5, 2, 0.1));
	private final SliderSetting posX = add(new SliderSetting("side_x", "Боком: влево-вправо", 0, -1, 1, 0.1));
	private final SliderSetting posY = add(new SliderSetting("side_y", "Боком: ниже-выше", 0, -1, 1, 0.1));
	private final SliderSetting posZ = add(new SliderSetting("side_z", "Боком: ближе-дальше", 0, -1, 1, 0.1));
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

	// Per hand state of the "side" animation clock: 0 is the left hand, 1 the right one.
	private final float[] lastProgress = new float[2];
	private final double[] startedAt = {-1000, -1000};

	/** Swords and axes always; the side sliders only while something uses that style. */
	@Override
	public int pinnedSettings() {
		boolean side = settings.stream().anyMatch(s -> s.get() == Style.SIDE);
		return side ? 7 : 2;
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

	/** The weapon is always held sideways; a hit sweeps it further to the side and brings it back. */
	private void side(PoseStack pose, float progress, int direction, float equip, double time) {
		float swing = Mth.sin(sideProgress(direction > 0 ? 1 : 0, progress, time) * Mth.PI);
		// Stays in place during the attack cooldown instead of dipping off screen.
		pose.translate(0, equip * 0.6f, 0);
		pose.translate(direction * posX.get().floatValue() * 0.4f, posY.get().floatValue() * 0.3f, posZ.get().floatValue() * -0.5f);

		pose.translate(direction * -0.3f * swing, -0.02f * swing, -0.12f * swing);
		pose.mulPose(Axis.YP.rotationDegrees(direction * 45 * swing));
		pose.mulPose(Axis.ZP.rotationDegrees(direction * 20 * swing));
		pose.mulPose(Axis.XP.rotationDegrees(-30 * swing));

		// The classic sideways sword pose.
		pose.translate(direction * -0.14f, 0.08f, 0.14f);
		pose.mulPose(Axis.XP.rotationDegrees(-102.25f));
		pose.mulPose(Axis.YP.rotationDegrees(direction * 13.365f));
		pose.mulPose(Axis.ZP.rotationDegrees(direction * 78.05f));
		float scale = size.get().floatValue();
		pose.scale(scale, scale, scale);
	}

	/** Own clock in game ticks, so the speed setting changes only the look and never the attack itself. */
	private float sideProgress(int hand, float vanilla, double time) {
		boolean newHit = vanilla > 0 && (lastProgress[hand] == 0 || vanilla < lastProgress[hand] - 0.3f);
		lastProgress[hand] = vanilla;
		double t = (time - startedAt[hand]) / (6 / speed.get());
		if (newHit && (t >= 1 || t < 0)) {
			startedAt[hand] = time;
			return 0;
		}
		return t >= 0 && t < 1 ? (float) t : 0;
	}

	/** Returns false when the vanilla animation must play. */
	public boolean apply(ItemStack stack, PoseStack pose, float progress, int direction, float equip, double time) {
		if (!isEnabled()) return false;
		Style style = styleFor(stack);
		if (style == Style.VANILLA) return false;
		if (style == Style.SIDE) {
			side(pose, progress, direction, equip, time);
			return true;
		}
		if (progress <= 0) return true;

		// Vanilla lowers the weapon during the attack cooldown, which would hide the swing.
		float keepUp = Math.min(1, Math.min(progress * 6, (1 - progress) * 3));
		pose.translate(0, equip * 0.6f * keepUp, 0);

		float swing = Mth.sin(progress * Mth.PI);
		float fast = Mth.sin(Mth.sqrt(progress) * Mth.PI);
		switch (style) {
			case REALISTIC -> {
				pose.translate(direction * -0.7f * fast, 0.22f * swing, -0.1f * swing);
				pose.mulPose(Axis.YP.rotationDegrees(direction * 20 * fast));
				pose.mulPose(Axis.ZP.rotationDegrees(direction * 85 * fast));
				pose.mulPose(Axis.XP.rotationDegrees(-20 * fast));
			}
			case FORWARD -> {
				// The blade levels out quickly, then lunges away from the camera and back.
				float aim = Math.min(1, Math.min(progress * 5, (1 - progress) * 3));
				pose.translate(direction * -0.5f * aim, 0.24f * aim, -0.6f * swing);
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
