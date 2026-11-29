package com.example.glowore.client.mixin;

import com.example.glowore.client.CultivationClientState;
import net.minecraft.client.player.ClientInput;
import net.minecraft.client.player.KeyboardInput;
import net.minecraft.world.entity.player.Input;
import net.minecraft.world.phys.Vec2;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Khóa di chuyển khi tu luyện (Phần 6C): sau khi {@code KeyboardInput.tick()} đọc phím, xóa trạng thái phím
 * (đi, nhảy, ngồi, chạy) và vector di chuyển. Chuột vẫn xoay góc nhìn bình thường. Khi dừng tu luyện, tick sau đọc phím lại
 * như cũ. Kế thừa ClientInput để truy cập field protected {@code moveVector}.
 */
@Mixin(KeyboardInput.class)
public abstract class KeyboardInputMixin extends ClientInput {
	@Inject(method = "tick", at = @At("TAIL"))
	private void glowore$lockMovementWhileCultivating(CallbackInfo ci) {
		if (CultivationClientState.active()) {
			this.keyPresses = Input.EMPTY;
			this.moveVector = Vec2.ZERO;
		}
	}
}
