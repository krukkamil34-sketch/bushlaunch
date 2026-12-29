package pl.bushstar.client.mixin;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.hud.InGameHud;
import net.minecraft.client.render.RenderTickCounter;
import net.minecraft.scoreboard.ScoreboardObjective;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(InGameHud.class) abstract class HudMixin {
    @Inject(method = "render(Lnet/minecraft/client/gui/DrawContext;Lnet/minecraft/client/render/RenderTickCounter;)V", at = @At("TAIL"), require = 0)
    private void bush$hud(DrawContext c, RenderTickCounter t, CallbackInfo ci) { try { Bush.hud(c, t.getTickDelta(true)); } catch (Throwable e) { Bush.log("HUD", e); } }
    @Inject(method = "renderCrosshair(Lnet/minecraft/client/gui/DrawContext;Lnet/minecraft/client/render/RenderTickCounter;)V", at = @At("HEAD"), cancellable = true, require = 0)
    private void bush$cross(DrawContext c, RenderTickCounter t, CallbackInfo ci) { if (Mods.cross.active() && !Bush.mc().getDebugHud().shouldShowDebugHud()) { Mods.cross.guard(() -> Mods.cross.draw(c)); if (Mods.cross.active()) ci.cancel(); } }
    @Inject(method = "renderScoreboardSidebar(Lnet/minecraft/client/gui/DrawContext;Lnet/minecraft/scoreboard/ScoreboardObjective;)V", at = @At("HEAD"), cancellable = true, require = 0)
    private void bush$board(DrawContext c, ScoreboardObjective o, CallbackInfo ci) { if (Mods.board.active()) { Mods.board.seen(o); ci.cancel(); } }
    @Inject(method = "renderStatusEffectOverlay(Lnet/minecraft/client/gui/DrawContext;Lnet/minecraft/client/render/RenderTickCounter;)V", at = @At("HEAD"), cancellable = true, require = 0)
    private void bush$fx(DrawContext c, RenderTickCounter t, CallbackInfo ci) { if (Mods.potions.active() && Mods.potions.vanilla.v) ci.cancel(); }
    @Inject(method = "renderHotbar(Lnet/minecraft/client/gui/DrawContext;Lnet/minecraft/client/render/RenderTickCounter;)V", at = @At("HEAD"), cancellable = true, require = 0)
    private void bush$hotbar(DrawContext c, RenderTickCounter t, CallbackInfo ci) { if (Mods.hotbar.active()) { Mods.hotbar.guard(() -> Mods.hotbar.draw(c, t.getTickDelta(true))); if (Mods.hotbar.active()) ci.cancel(); } }
}
