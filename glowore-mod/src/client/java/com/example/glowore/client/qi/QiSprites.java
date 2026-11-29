package com.example.glowore.client.qi;

import com.example.glowore.GlowOreMod;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.texture.TextureAtlas;
import net.minecraft.client.renderer.texture.TextureAtlasSprite;
import net.minecraft.data.AtlasIds;
import net.minecraft.resources.Identifier;

/**
 * Tra sprite trong atlas particle: ảnh của mod (assets/glowore/textures/particle/qi_*.png, sinh bởi tools/gen_qi_assets.py)
 * có mã {@code glowore:qi_glow}, {@code qi_star}, {@code qi_ring}, {@code qi_shard}.
 * Không cache giữa các lần — atlas được dựng lại khi tải lại tài nguyên (F3+T).
 */
public final class QiSprites {
	public static final String GLOW = "qi_glow";
	public static final String STAR = "qi_star";
	public static final String RING = "qi_ring";
	public static final String SHARD = "qi_shard";

	private static boolean missingLogged;

	private QiSprites() {
	}

	public static TextureAtlasSprite get(String name) {
		if (!QiRenderLayers.isAdditive()) name = name + "_a"; // lùi về lớp trong suốt: ảnh mã hóa bằng alpha
		TextureAtlas atlas = Minecraft.getInstance().getAtlasManager().getAtlasOrThrow(AtlasIds.PARTICLES);
		TextureAtlasSprite sprite = atlas.getSprite(Identifier.fromNamespaceAndPath(GlowOreMod.MOD_ID, name));
		if (sprite == atlas.missingSprite() && !missingLogged) {
			missingLogged = true;
			GlowOreMod.LOGGER.error("Thiếu sprite particle glowore:{} trong atlas particle", name);
		}
		return sprite;
	}
}
