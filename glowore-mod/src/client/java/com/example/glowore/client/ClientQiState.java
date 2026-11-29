package com.example.glowore.client;

import com.example.glowore.network.QiPayloads;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;

/**
 * Hạt khí đang hiển thị phía client (chỉ để vẽ — server mới quyết định hạt nào hợp lệ).
 * Phần giao diện (vẽ hạt, bấm chuột) làm ở phần sau; ở đây chỉ lưu và tự hết hạn.
 */
public final class ClientQiState {
	public record Shown(QiPayloads.Particle particle, long expireClientTick) {
	}

	private static final Map<Integer, Shown> PARTICLES = new LinkedHashMap<>();
	private static boolean active;
	private static long clientTick;

	private ClientQiState() {
	}

	public static boolean active() {
		return active;
	}

	public static Collection<Shown> particles() {
		return Collections.unmodifiableCollection(PARTICLES.values());
	}

	static void onState(boolean isActive) {
		active = isActive;
		if (!isActive) PARTICLES.clear();
		if (net.minecraft.client.Minecraft.getInstance().gui.screen() instanceof LinhKhiScreen screen) screen.refresh();
	}

	static void onSpawn(QiPayloads.Spawn spawn) {
		for (QiPayloads.Particle p : spawn.particles()) {
			PARTICLES.put(p.id(), new Shown(p, clientTick + p.lifetimeTicks()));
		}
	}

	static void tick() {
		clientTick++;
		PARTICLES.values().removeIf(s -> clientTick > s.expireClientTick());
	}

	/** Báo server đã bấm hạt id (server kiểm tra). */
	public static void click(int id) {
		if (PARTICLES.remove(id) != null) ClientPlayNetworking.send(new QiPayloads.Click(id));
	}

	static void clear() {
		active = false;
		PARTICLES.clear();
	}
}
