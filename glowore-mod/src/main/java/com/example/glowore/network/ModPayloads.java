package com.example.glowore.network;

import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;

/** Đăng ký mọi kiểu gói tin. Phải gọi ĐẦU TIÊN trong onInitialize, trước khi bất kỳ hệ thống nào đăng ký bộ nhận. */
public final class ModPayloads {
	private ModPayloads() {
	}

	public static void registerAll() {
		var serverbound = PayloadTypeRegistry.serverboundPlay();
		var clientbound = PayloadTypeRegistry.clientboundPlay();
		MenuPayloads.registerTypes(serverbound, clientbound);
		ReincarnationPayloads.registerTypes(serverbound, clientbound);
		QiPayloads.registerTypes(serverbound, clientbound);
	}
}
