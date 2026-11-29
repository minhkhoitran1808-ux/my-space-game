package com.example.glowore.mixin;

import com.example.glowore.reincarnation.ReincarnationService;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** Lấy món đồ giữ lại ra khỏi túi ngay trước khi vanilla rơi toàn bộ đồ lúc chết. */
@Mixin(Player.class)
public abstract class PlayerDropEquipmentMixin {
	@Inject(method = "dropEquipment", at = @At("HEAD"))
	private void glowore$stashKeptItem(ServerLevel level, CallbackInfo ci) {
		if ((Object) this instanceof ServerPlayer player) {
			ReincarnationService.stashKeptItem(player, level);
		}
	}
}
