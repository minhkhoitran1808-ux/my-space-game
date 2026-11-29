package com.example.glowore.command;

import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.Milestone;
import com.example.glowore.core.MilestoneService;
import com.example.glowore.core.ModAttachments;
import com.example.glowore.core.PlayerCultivation;
import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.brigadier.context.CommandContext;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import java.util.Arrays;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.commands.SharedSuggestionProvider;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;

/** /linhkhi — xem trạng thái; (op) thêm/xoá mốc và đặt tu vi để test. */
public final class LinhKhiCommand {
	private LinhKhiCommand() {
	}

	public static void register() {
		CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) -> build(dispatcher));
	}

	private static void build(CommandDispatcher<CommandSourceStack> dispatcher) {
		dispatcher.register(Commands.literal("linhkhi")
				.executes(LinhKhiCommand::status)
				.then(Commands.literal("moc").requires(Commands.hasPermission(Commands.LEVEL_GAMEMASTERS))
						.then(Commands.literal("them")
								.then(Commands.argument("moc", StringArgumentType.word())
										.suggests((c, b) -> SharedSuggestionProvider.suggest(
												Arrays.stream(Milestone.values()).map(Milestone::id), b))
										.executes(c -> changeMilestone(c, true))))
						.then(Commands.literal("xoa")
								.then(Commands.argument("moc", StringArgumentType.word())
										.suggests((c, b) -> SharedSuggestionProvider.suggest(
												Arrays.stream(Milestone.values()).map(Milestone::id), b))
										.executes(c -> changeMilestone(c, false)))))
				.then(Commands.literal("milestone").requires(Commands.hasPermission(Commands.LEVEL_GAMEMASTERS))
						.then(Commands.literal("set")
								.then(Commands.argument("n", IntegerArgumentType.integer(0, LinhKhiConfig.MAX_MILESTONES))
										.executes(LinhKhiCommand::setMilestoneCount))))
				.then(Commands.literal("tuluyen")
						.then(Commands.literal("batdau").executes(c -> {
							com.example.glowore.cultivation.QiService.start(c.getSource().getPlayerOrException());
							return 1;
						}))
						.then(Commands.literal("dung").executes(c -> {
							com.example.glowore.cultivation.QiService.stop(c.getSource().getPlayerOrException(),
									com.example.glowore.cultivation.QiService.StopReason.MANUAL);
							return 1;
						}))
						.then(Commands.literal("thongke").executes(c -> {
							var player = c.getSource().getPlayerOrException();
							c.getSource().sendSuccess(() -> com.example.glowore.cultivation.QiService.stats(player), false);
							return 1;
						})))
				.then(Commands.literal("auto-click").requires(Commands.hasPermission(Commands.LEVEL_GAMEMASTERS))
						.executes(c -> autoClick(c, null))
						.then(Commands.literal("on").executes(c -> autoClick(c, true)))
						.then(Commands.literal("off").executes(c -> autoClick(c, false))))
				.then(Commands.literal("penalty").requires(Commands.hasPermission(Commands.LEVEL_GAMEMASTERS))
						.then(Commands.literal("set")
								.then(Commands.argument("percent", IntegerArgumentType.integer(1, 100))
										.suggests((c, b) -> SharedSuggestionProvider.suggest(
												com.example.glowore.reincarnation.ReincarnationService.options().stream().map(String::valueOf), b))
										.executes(c -> setPenalty(c, c.getSource().getPlayerOrException()))
										.then(Commands.argument("player", net.minecraft.commands.arguments.EntityArgument.player())
												.executes(c -> setPenalty(c, net.minecraft.commands.arguments.EntityArgument.getPlayer(c, "player")))))))
				.then(Commands.literal("tuvi").requires(Commands.hasPermission(Commands.LEVEL_GAMEMASTERS))
						.then(Commands.literal("exp")
								.then(Commands.argument("amount", IntegerArgumentType.integer(1, 1_000_000))
										.executes(LinhKhiCommand::addExp)))
						.then(Commands.literal("dat")
								.then(Commands.argument("extraHp", IntegerArgumentType.integer(0))
										.then(Commands.argument("exp", IntegerArgumentType.integer(0))
												.executes(LinhKhiCommand::setCultivation))))));
	}

	private static int status(CommandContext<CommandSourceStack> ctx) throws CommandSyntaxException {
		CommandSourceStack src = ctx.getSource();
		int n = MilestoneService.count(src.getServer());
		src.sendSuccess(() -> Component.translatable("glowore.cmd.status.header", n, LinhKhiConfig.MAX_MILESTONES), false);
		for (Milestone m : Milestone.values()) {
			boolean has = com.example.glowore.core.LinhKhiWorldData.get(src.getServer()).has(m);
			src.sendSuccess(() -> Component.translatable(has ? "glowore.cmd.status.milestone.yes" : "glowore.cmd.status.milestone.no",
					Component.translatable(m.translationKey())), false);
		}
		ServerPlayer player = src.getPlayer();
		if (player != null) {
			PlayerCultivation c = ModAttachments.get(player);
			src.sendSuccess(() -> Component.translatable("glowore.cmd.status.cultivation",
					c.extraHp(), c.exp(), lossText(c.lossPercent())), false);
		}
		return n;
	}

	private static Component lossText(int percent) {
		return percent == 0 ? Component.translatable("glowore.cmd.status.loss.unset") : Component.literal(percent + "%");
	}

	private static int changeMilestone(CommandContext<CommandSourceStack> ctx, boolean grant) {
		CommandSourceStack src = ctx.getSource();
		String id = StringArgumentType.getString(ctx, "moc");
		var milestone = Milestone.fromId(id);
		if (milestone.isEmpty()) {
			src.sendFailure(Component.translatable("glowore.cmd.unknown_milestone", id));
			return 0;
		}
		boolean changed = grant
				? MilestoneService.grant(src.getServer(), milestone.get())
				: MilestoneService.revoke(src.getServer(), milestone.get());
		if (!changed) {
			src.sendFailure(Component.translatable(grant ? "glowore.cmd.already_has" : "glowore.cmd.not_has",
					Component.translatable(milestone.get().translationKey())));
			return 0;
		}
		return 1;
	}

	/** Đạt đúng n mốc đầu tiên (theo thứ tự), thu hồi phần còn lại. */
	private static int setMilestoneCount(CommandContext<CommandSourceStack> ctx) {
		CommandSourceStack src = ctx.getSource();
		int n = IntegerArgumentType.getInteger(ctx, "n");
		Milestone[] all = Milestone.values();
		for (int i = all.length - 1; i >= n; i--) MilestoneService.revoke(src.getServer(), all[i]);
		for (int i = 0; i < n; i++) MilestoneService.grant(src.getServer(), all[i]);
		src.sendSuccess(() -> Component.translatable("glowore.cmd.milestone_set", n, LinhKhiConfig.MAX_MILESTONES), true);
		return n;
	}

	private static int autoClick(CommandContext<CommandSourceStack> ctx, Boolean value) throws CommandSyntaxException {
		boolean on = com.example.glowore.cultivation.QiService.toggleAutoClick(ctx.getSource().getPlayerOrException(), value);
		ctx.getSource().sendSuccess(() -> Component.translatable("glowore.qi.autoclick",
				Component.translatable(on ? "options.on" : "options.off")), false);
		return on ? 1 : 0;
	}

	private static int setPenalty(CommandContext<CommandSourceStack> ctx, ServerPlayer target) {
		int percent = IntegerArgumentType.getInteger(ctx, "percent");
		var options = com.example.glowore.reincarnation.ReincarnationService.options();
		if (!options.contains(percent)) {
			ctx.getSource().sendFailure(Component.translatable("glowore.cmd.penalty_invalid", options.toString()));
			return 0;
		}
		com.example.glowore.reincarnation.ReincarnationService.adminSetPenalty(target, percent);
		ctx.getSource().sendSuccess(() -> Component.translatable("glowore.cmd.penalty_set", target.getDisplayName(), percent), true);
		return 1;
	}

	private static int addExp(CommandContext<CommandSourceStack> ctx) throws CommandSyntaxException {
		CommandSourceStack src = ctx.getSource();
		int amount = IntegerArgumentType.getInteger(ctx, "amount");
		int steps = com.example.glowore.cultivation.CultivationService.addExp(src.getPlayerOrException(), amount);
		src.sendSuccess(() -> Component.translatable("glowore.cmd.exp_added", amount, steps), false);
		return steps;
	}

	private static int setCultivation(CommandContext<CommandSourceStack> ctx) throws CommandSyntaxException {
		CommandSourceStack src = ctx.getSource();
		ServerPlayer player = src.getPlayerOrException();
		int extraHp = Math.min(IntegerArgumentType.getInteger(ctx, "extraHp"), LinhKhiConfig.get().maxExtraHp());
		int exp = IntegerArgumentType.getInteger(ctx, "exp");
		com.example.glowore.cultivation.CultivationService.set(player, ModAttachments.get(player).withExtraHp(extraHp).withExp(exp));
		src.sendSuccess(() -> Component.translatable("glowore.cmd.cultivation_set", extraHp, exp), false);
		return 1;
	}
}
