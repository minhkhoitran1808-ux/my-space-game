package com.example.glowore.core;

import com.example.glowore.GlowOreMod;
import net.fabricmc.fabric.api.attachment.v1.AttachmentRegistry;
import net.fabricmc.fabric.api.attachment.v1.AttachmentType;
import net.minecraft.server.level.ServerPlayer;

/** Dữ liệu gắn vào thực thể (lưu cùng file người chơi). */
public final class ModAttachments {
	/**
	 * Dữ liệu tu luyện. KHÔNG dùng copyOnDeath: trong Fabric API cho 26.3, bản sao copyOnDeath được thực hiện SAU
	 * cả COPY_FROM lẫn AFTER_RESPAWN (đã kiểm tra trong game), nên mọi xử lý lúc hồi sinh sẽ đọc giá trị mặc định
	 * và thay đổi của mình bị ghi đè. Thay vào đó tự sao chép ở COPY_FROM (xem {@link #init()}).
	 */
	public static final AttachmentType<PlayerCultivation> CULTIVATION = AttachmentRegistry.create(
			GlowOreMod.id("cultivation"),
			builder -> builder
					.persistent(PlayerCultivation.CODEC)
					.initializer(() -> PlayerCultivation.DEFAULT));

	/** Món đồ giữ lại + tu vi đã mất, chờ trả khi hồi sinh. Chuyển sang người chơi mới bằng tay ở COPY_FROM. */
	public static final AttachmentType<com.example.glowore.reincarnation.PendingRespawn> PENDING_RESPAWN =
			AttachmentRegistry.create(GlowOreMod.id("pending_respawn"),
					builder -> builder.persistent(com.example.glowore.reincarnation.PendingRespawn.CODEC));

	private ModAttachments() {
	}

	/** Gọi sớm trong onInitialize: đăng ký attachment và sao chép tu vi khi hồi sinh / ra khỏi End. */
	public static void init() {
		net.fabricmc.fabric.api.entity.event.v1.ServerPlayerEvents.COPY_FROM.register(
				(oldPlayer, newPlayer, alive) -> newPlayer.setAttached(CULTIVATION, get(oldPlayer)));
	}

	public static PlayerCultivation get(ServerPlayer player) {
		return player.getAttachedOrCreate(CULTIVATION);
	}

	public static void set(ServerPlayer player, PlayerCultivation value) {
		player.setAttached(CULTIVATION, value);
	}
}
