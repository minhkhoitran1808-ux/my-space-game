package com.example.glowore.reincarnation;

import com.example.glowore.GlowOreMod;
import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.ModAttachments;
import com.example.glowore.core.PlayerCultivation;
import com.example.glowore.cultivation.CultivationService;
import com.example.glowore.network.MenuNetworking;
import com.example.glowore.network.ReincarnationPayloads;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.WeakHashMap;
import net.fabricmc.fabric.api.entity.event.v1.ServerLivingEntityEvents;
import net.fabricmc.fabric.api.entity.event.v1.ServerPlayerEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.gamerules.GameRules;

/**
 * Luân hồi. Thứ tự sự kiện khi chết trong 26.3 (đã kiểm tra bằng bytecode):
 * <ol>
 *   <li>{@code ServerPlayer.die} → {@code dropAllDeathLoot} → {@code Player.dropEquipment}:
 *       mixin ở HEAD gọi {@link #stashKeptItem} — lấy món đồ ra TRƯỚC khi vanilla rơi đồ.
 *       (Không dùng ALLOW_DEATH: nó chạy trước cả vật tổ, có thể "chết hụt".)</li>
 *   <li>Cuối {@code ServerPlayer.die} → Fabric {@code AFTER_DEATH}: {@link #onDeath} trừ tu vi trên người chơi cũ.</li>
 *   <li>{@code PlayerList.respawn} → {@code restoreFrom} → {@code COPY_FROM}: tự chuyển tu vi + món đồ chờ trả sang
 *       người chơi mới (copyOnDeath của Fabric chạy muộn hơn AFTER_RESPAWN nên không dùng)
 *       → {@code AFTER_RESPAWN}: {@link #onRespawn} trả đồ, thông báo.</li>
 * </ol>
 * Hồi sinh do vanilla xử lý (giường nếu có, không thì điểm spawn thế giới); không đổi gamerule.
 */
public final class ReincarnationService {
	/** Người chơi (thực thể) đã xử lý mất tu vi — mỗi lần chết là một thực thể riêng. */
	private static final Set<ServerPlayer> DEATH_HANDLED = Collections.newSetFromMap(new WeakHashMap<>());

	private ReincarnationService() {
	}

	public static void register() {
		ServerPlayNetworking.registerGlobalReceiver(ReincarnationPayloads.ChoosePenalty.TYPE,
				(payload, ctx) -> choosePenalty(ctx.player(), payload.percent()));
		ServerPlayNetworking.registerGlobalReceiver(ReincarnationPayloads.MarkKeptSlot.TYPE,
				(payload, ctx) -> markKeptSlot(ctx.player()));
		ServerPlayConnectionEvents.JOIN.register((handler, sender, server) -> promptIfNeeded(handler.getPlayer()));

		// Chưa chọn mức mất tu vi = chưa thật sự "vào" thế giới: không nhận sát thương.
		ServerLivingEntityEvents.ALLOW_DAMAGE.register((entity, source, amount) ->
				!(entity instanceof ServerPlayer player) || ModAttachments.get(player).hasChosenPenalty());

		ServerLivingEntityEvents.AFTER_DEATH.register((entity, source) -> {
			if (entity instanceof ServerPlayer player) onDeath(player);
		});
		// Chuyển món đồ chờ trả sang người chơi mới và gỡ khỏi người chơi cũ (không để Fabric sao chép muộn → nhân đôi).
		ServerPlayerEvents.COPY_FROM.register((oldPlayer, newPlayer, alive) -> {
			PendingRespawn pending = oldPlayer.getAttached(ModAttachments.PENDING_RESPAWN);
			if (pending != null) {
				newPlayer.setAttached(ModAttachments.PENDING_RESPAWN, pending);
				oldPlayer.removeAttached(ModAttachments.PENDING_RESPAWN);
			}
		});
		ServerPlayerEvents.AFTER_RESPAWN.register((oldPlayer, newPlayer, alive) -> {
			if (!alive) onRespawn(newPlayer);
		});
	}

	// ------------------------------------------------------------------ chọn mức mất tu vi

	public static List<Integer> options() {
		return Arrays.stream(LinhKhiConfig.get().reincarnation.lossPercentOptions).boxed().toList();
	}

	public static void promptIfNeeded(ServerPlayer player) {
		if (!ModAttachments.get(player).hasChosenPenalty()) {
			ServerPlayNetworking.send(player, new ReincarnationPayloads.PenaltyPrompt(options()));
		}
	}

	private static void choosePenalty(ServerPlayer player, int percent) {
		PlayerCultivation c = ModAttachments.get(player);
		if (c.hasChosenPenalty()) { // đã khóa
			closePrompt(player);
			return;
		}
		if (!options().contains(percent)) return;
		ModAttachments.set(player, c.withLossPercent(percent));
		closePrompt(player);
		player.sendSystemMessage(Component.translatable("glowore.reincarnation.chosen",
				Component.translatable("glowore.reincarnation.name"), percent));
		MenuNetworking.sendData(player);
	}

	/** Admin: đặt lại mức mất tu vi (lệnh /linhkhi penalty set). */
	public static void adminSetPenalty(ServerPlayer player, int percent) {
		ModAttachments.set(player, ModAttachments.get(player).withLossPercent(percent));
		closePrompt(player);
		MenuNetworking.sendData(player);
	}

	private static void closePrompt(ServerPlayer player) {
		ServerPlayNetworking.send(player, new ReincarnationPayloads.PenaltyPrompt(List.of()));
	}

	// ------------------------------------------------------------------ đánh dấu món đồ giữ lại

	private static void markKeptSlot(ServerPlayer player) {
		Inventory inv = player.getInventory();
		int slot = inv.getSelectedSlot();
		ItemStack held = inv.getItem(slot);
		PlayerCultivation c = ModAttachments.get(player);
		if (held.isEmpty()) {
			ModAttachments.set(player, c.withKeptSlot(PlayerCultivation.NO_SLOT));
			player.sendOverlayMessage(Component.translatable("glowore.reincarnation.kept.clear"));
		} else {
			ModAttachments.set(player, c.withKeptSlot(slot));
			player.sendOverlayMessage(Component.translatable("glowore.reincarnation.kept.set", held.getHoverName()));
		}
		MenuNetworking.sendData(player);
	}

	// ------------------------------------------------------------------ chết / hồi sinh

	/** Gọi từ mixin ở đầu {@code Player.dropEquipment}, trước khi vanilla rơi toàn bộ túi đồ. */
	public static void stashKeptItem(ServerPlayer player, ServerLevel level) {
		if (level.getGameRules().get(GameRules.KEEP_INVENTORY)) return; // vanilla đã giữ hết
		PlayerCultivation c = ModAttachments.get(player);
		int slot = c.keptSlot();
		Inventory inv = player.getInventory();
		if (slot < 0 || slot >= inv.getContainerSize()) return;
		if (inv.getItem(slot).isEmpty()) {
			ModAttachments.set(player, c.withKeptSlot(PlayerCultivation.NO_SLOT));
			return;
		}
		ItemStack kept = inv.removeItemNoUpdate(slot); // giữ nguyên ItemStack (enchant, tên, độ bền...)
		player.setAttached(ModAttachments.PENDING_RESPAWN, new PendingRespawn(kept, slot, 0, 0));
	}

	private static void onDeath(ServerPlayer player) {
		if (!DEATH_HANDLED.add(player)) return; // phòng sự kiện bắn hai lần
		ReincarnationMath.Loss loss = ReincarnationMath.apply(ModAttachments.get(player));
		ModAttachments.set(player, loss.after());
		PendingRespawn pending = player.getAttached(ModAttachments.PENDING_RESPAWN);
		if (pending == null) pending = new PendingRespawn(ItemStack.EMPTY, -1, 0, 0);
		player.setAttached(ModAttachments.PENDING_RESPAWN, pending.withLoss(loss.lostHp(), loss.lostExp()));
		GlowOreMod.LOGGER.info("Luân hồi: {} mất {} HP tu luyện, {} KN (giữ: {})", player.getScoreboardName(),
				loss.lostHp(), loss.lostExp(), pending.kept().isEmpty() ? "-" : pending.kept());
	}

	private static void onRespawn(ServerPlayer player) {
		PendingRespawn pending = player.getAttached(ModAttachments.PENDING_RESPAWN);
		player.removeAttached(ModAttachments.PENDING_RESPAWN);
		LinhKhiConfig cfg = LinhKhiConfig.get();
		if (pending != null) {
			if (!pending.kept().isEmpty()) {
				giveBack(player, pending.kept(), pending.slot());
				player.sendSystemMessage(Component.translatable("glowore.reincarnation.kept.returned",
						pending.kept().getHoverName()));
			}
			player.sendSystemMessage(Component.translatable("glowore.reincarnation.respawn",
					CultivationService.hearts(pending.lostHp(), cfg), pending.lostExp()));
		}
		// keptSlot giữ theo vị trí; ô trống thì bỏ đánh dấu
		PlayerCultivation c = ModAttachments.get(player);
		int slot = c.keptSlot();
		if (slot >= 0 && (slot >= player.getInventory().getContainerSize() || player.getInventory().getItem(slot).isEmpty())) {
			ModAttachments.set(player, c.withKeptSlot(PlayerCultivation.NO_SLOT));
		}
		MenuNetworking.sendData(player);
	}

	private static void giveBack(ServerPlayer player, ItemStack stack, int slot) {
		Inventory inv = player.getInventory();
		if (slot >= 0 && slot < inv.getContainerSize() && inv.getItem(slot).isEmpty()) {
			inv.setItem(slot, stack);
		} else if (!inv.add(stack) && !stack.isEmpty()) {
			ServerLevel level = player.level();
			level.addFreshEntity(new ItemEntity(level, player.getX(), player.getY(), player.getZ(), stack));
		}
	}
}
