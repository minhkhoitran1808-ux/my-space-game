package com.example.glowore.core;

import com.example.glowore.GlowOreMod;
import net.fabricmc.fabric.api.attachment.v1.AttachmentRegistry;
import net.fabricmc.fabric.api.attachment.v1.AttachmentType;
import net.minecraft.server.level.ServerPlayer;

/** Dữ liệu gắn vào thực thể (lưu cùng file người chơi). */
public final class ModAttachments {
	/** Dữ liệu tu luyện. Giữ nguyên khi hồi sinh; việc trừ tu vi do phần Luân Hồi xử lý. */
	public static final AttachmentType<PlayerCultivation> CULTIVATION = AttachmentRegistry.create(
			GlowOreMod.id("cultivation"),
			builder -> builder
					.persistent(PlayerCultivation.CODEC)
					.initializer(() -> PlayerCultivation.DEFAULT)
					.copyOnDeath());

	private ModAttachments() {
	}

	/** Gọi sớm trong onInitialize để lớp được nạp và đăng ký. */
	public static void init() {
	}

	public static PlayerCultivation get(ServerPlayer player) {
		return player.getAttachedOrCreate(CULTIVATION);
	}

	public static void set(ServerPlayer player, PlayerCultivation value) {
		player.setAttached(CULTIVATION, value);
	}
}
