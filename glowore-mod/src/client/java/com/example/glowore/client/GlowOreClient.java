package com.example.glowore.client;

import com.example.glowore.GlowOreMod;
import net.fabricmc.api.ClientModInitializer;

/** Entrypoint chỉ dành cho client. */
public class GlowOreClient implements ClientModInitializer {
	@Override
	public void onInitializeClient() {
		GlowOreMod.LOGGER.info("Linh khí loaded (client)");
	}
}
