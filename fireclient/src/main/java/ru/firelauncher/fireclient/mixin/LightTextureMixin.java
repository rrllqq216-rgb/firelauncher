package ru.firelauncher.fireclient.mixin;

import com.llamalad7.mixinextras.injector.ModifyExpressionValue;
import net.minecraft.client.renderer.LightTexture;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import ru.firelauncher.fireclient.module.Modules;

@Mixin(LightTexture.class)
public class LightTextureMixin {
	@ModifyExpressionValue(method = "updateLightTexture", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/OptionInstance;get()Ljava/lang/Object;", ordinal = 2))
	private Object fireclient$fullbright(Object original) {
		return Modules.FULLBRIGHT.isEnabled() ? (Object) Modules.FULLBRIGHT.brightness.get() : original;
	}
}
