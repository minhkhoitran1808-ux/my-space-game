package com.example.glowore;

import com.example.glowore.command.LinhKhiCommand;
import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.MilestoneTracker;
import com.example.glowore.core.ModAttachments;
import com.example.glowore.cultivation.CultivationService;
import com.example.glowore.cultivation.QiService;
import com.example.glowore.monster.MonsterScalingEvents;
import com.example.glowore.network.MenuNetworking;
import com.example.glowore.network.ModPayloads;
import com.example.glowore.reincarnation.ReincarnationService;
import net.fabricmc.api.ModInitializer;
import net.minecraft.resources.Identifier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Entrypoint chung (chạy cả ở server lẫn client). */
public class GlowOreMod implements ModInitializer {
	public static final String MOD_ID = "glowore";
	public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

	@Override
	public void onInitialize() {
		LinhKhiConfig.load();
		com.example.glowore.cultivation.QiMath.rebuildTables(LinhKhiConfig.get());
		ModPayloads.registerAll();
		ModAttachments.init();
		MilestoneTracker.register();
		MonsterScalingEvents.register();
		CultivationService.register();
		QiService.register();
		LinhKhiCommand.register();
		MenuNetworking.register();
		ReincarnationService.register();
		LOGGER.info("Linh khí loaded");
	}

	public static Identifier id(String path) {
		return Identifier.fromNamespaceAndPath(MOD_ID, path);
	}
}
