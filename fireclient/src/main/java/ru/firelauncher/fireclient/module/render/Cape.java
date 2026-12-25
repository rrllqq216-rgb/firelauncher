package ru.firelauncher.fireclient.module.render;

import net.minecraft.core.ClientAsset;
import ru.firelauncher.fireclient.FireClient;
import ru.firelauncher.fireclient.module.Category;
import ru.firelauncher.fireclient.module.Module;

public class Cape extends Module {
	public static final ClientAsset.Texture TEXTURE = new ClientAsset.ResourceTexture(FireClient.id("cape/fire"));

	public Cape() {
		super("cape", "Плащ FireClient", "Огненный плащ (пока виден только вам)", Category.VISUAL, true);
	}
}
