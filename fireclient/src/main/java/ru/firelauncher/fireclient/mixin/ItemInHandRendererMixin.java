package ru.firelauncher.fireclient.mixin;

import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import com.llamalad7.mixinextras.injector.wrapoperation.WrapOperation;
import com.llamalad7.mixinextras.sugar.Local;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.ItemInHandRenderer;
import net.minecraft.world.entity.HumanoidArm;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import ru.firelauncher.fireclient.module.Modules;

@Mixin(ItemInHandRenderer.class)
public class ItemInHandRendererMixin {
	@WrapOperation(method = "renderArmWithItem", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/renderer/ItemInHandRenderer;swingArm(FLcom/mojang/blaze3d/vertex/PoseStack;ILnet/minecraft/world/entity/HumanoidArm;)V"))
	private void fireclient$swing(ItemInHandRenderer self, float progress, PoseStack pose, int direction, HumanoidArm arm, Operation<Void> original,
			@Local(argsOnly = true) ItemStack stack, @Local(argsOnly = true) AbstractClientPlayer player,
			@Local(argsOnly = true, ordinal = 0) float partialTick, @Local(argsOnly = true, ordinal = 3) float equip) {
		if (!Modules.SWING.apply(stack, pose, progress, direction, equip, player.tickCount + partialTick)) original.call(self, progress, pose, direction, arm);
	}

	// Spears use their own stab animation instead of swingArm.
	@WrapOperation(method = "renderArmWithItem", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/model/effects/SpearAnimations;firstPersonAttack(FLcom/mojang/blaze3d/vertex/PoseStack;ILnet/minecraft/world/entity/HumanoidArm;)V"))
	private void fireclient$stab(float progress, PoseStack pose, int direction, HumanoidArm arm, Operation<Void> original,
			@Local(argsOnly = true) ItemStack stack, @Local(argsOnly = true) AbstractClientPlayer player,
			@Local(argsOnly = true, ordinal = 0) float partialTick, @Local(argsOnly = true, ordinal = 3) float equip) {
		if (!Modules.SWING.apply(stack, pose, progress, direction, equip, player.tickCount + partialTick)) original.call(progress, pose, direction, arm);
	}
}
