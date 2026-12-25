package ru.firelauncher.fireclient.mixin;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.world.entity.player.PlayerSkin;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import ru.firelauncher.fireclient.module.Modules;
import ru.firelauncher.fireclient.module.render.Cape;

@Mixin(AbstractClientPlayer.class)
public class AbstractClientPlayerMixin {
	@ModifyReturnValue(method = "getSkin", at = @At("RETURN"))
	private PlayerSkin fireclient$cape(PlayerSkin skin) {
		if (!Modules.CAPE.isEnabled() || (Object) this != Minecraft.getInstance().player) return skin;
		return new PlayerSkin(skin.body(), Cape.TEXTURE, skin.elytra(), skin.model(), skin.secure());
	}
}
