package ru.firelauncher.fireclient.mixin;

import net.minecraft.client.MouseHandler;
import net.minecraft.client.input.MouseButtonInfo;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import ru.firelauncher.fireclient.module.Modules;
import ru.firelauncher.fireclient.module.hud.CpsTracker;

@Mixin(MouseHandler.class)
public class MouseHandlerMixin {
	@Inject(method = "onScroll", at = @At("HEAD"), cancellable = true)
	private void fireclient$scroll(long window, double horizontal, double vertical, CallbackInfo ci) {
		if (Modules.ZOOM.onScroll(vertical)) ci.cancel();
	}

	@Inject(method = "onButton", at = @At("HEAD"))
	private void fireclient$click(long window, MouseButtonInfo info, int action, CallbackInfo ci) {
		if (action == 1) CpsTracker.click(info.button());
	}
}
