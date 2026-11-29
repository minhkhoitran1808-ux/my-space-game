package com.example.glowore.client.qi;

import com.example.glowore.GlowOreMod;
import com.mojang.renderpearl.api.pipeline.BlendFunction;
import com.mojang.renderpearl.api.pipeline.ColorTargetState;
import com.mojang.renderpearl.api.pipeline.CompareOp;
import com.mojang.renderpearl.api.pipeline.DepthStencilState;
import com.mojang.renderpearl.api.pipeline.RenderPipeline;
import net.minecraft.client.particle.SingleQuadParticle;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.client.renderer.texture.TextureAtlas;

/**
 * Lớp vẽ particle CỘNG SÁNG (additive) — tương đương {@code blending: THREE.AdditiveBlending, depthWrite: false}
 * của các sprite quầng / sao / đuôi trong bản three.js. Cộng sáng làm quầng chồng lên nhau sáng dần thay vì che nhau
 * (hợp ban đêm / hang tối, và vẫn nhìn thấy trên nền tuyết).
 *
 * <p>Dựng từ chính snippet particle của game ({@code RenderPipelines.PARTICLE_SNIPPET}, private → mở bằng class-tweaker
 * glowore.classtweaker): cùng shader {@code core/particle}, chỉ đổi hàm pha trộn sang {@link BlendFunction#ADDITIVE}
 * và tắt ghi độ sâu (độ sâu đảo: so sánh GREATER_THAN_OR_EQUAL như các pipeline particle khác). Lớp không bán trong suốt
 * (translucent = false) nên không đi qua đường vẽ OIT của game. Nếu dựng lỗi thì lùi về {@code Layer.TRANSLUCENT}.
 */
public final class QiRenderLayers {
	private static SingleQuadParticle.Layer additive;
	private static boolean additiveOk;

	private QiRenderLayers() {
	}

	public static SingleQuadParticle.Layer additive() {
		if (additive == null) additive = build();
		return additive;
	}

	/**
	 * true nếu đang dùng pipeline cộng sáng thật. Khi đó ảnh mã hóa độ mờ trong RGB (alpha = 1) và mờ dần bằng cách nhân màu;
	 * khi lùi về lớp trong suốt thường thì dùng ảnh mã hóa bằng alpha (hậu tố {@code _a}).
	 */
	public static boolean isAdditive() {
		additive();
		return additiveOk;
	}

	private static SingleQuadParticle.Layer build() {
		try {
			RenderPipeline pipeline = RenderPipeline.builder(RenderPipelines.PARTICLE_SNIPPET)
					.withLocation(GlowOreMod.id("pipeline/qi_additive_particle"))
					.withColorTargetState(new ColorTargetState(BlendFunction.ADDITIVE))
					.withDepthStencilState(new DepthStencilState(CompareOp.GREATER_THAN_OR_EQUAL, false))
					.build();
			SingleQuadParticle.Layer layer = new SingleQuadParticle.Layer(false, TextureAtlas.LOCATION_PARTICLES, pipeline);
			additiveOk = true;
			return layer;
		} catch (Throwable t) {
			GlowOreMod.LOGGER.error("Không dựng được lớp particle cộng sáng, dùng lớp trong suốt thường", t);
			return SingleQuadParticle.Layer.TRANSLUCENT;
		}
	}
}
