package pl.bushstar.client.mixin;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.hud.PlayerListHud;
import net.minecraft.scoreboard.*;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(PlayerListHud.class) abstract class TabMixin {
    @Inject(method = "render(Lnet/minecraft/client/gui/DrawContext;ILnet/minecraft/scoreboard/Scoreboard;Lnet/minecraft/scoreboard/ScoreboardObjective;)V", at = @At("HEAD"), cancellable = true, require = 0)
    private void bush$tab(DrawContext c, int w, Scoreboard s, ScoreboardObjective o, CallbackInfo ci) { if (Mods.tab.active()) { Mods.tab.guard(() -> Mods.tab.draw(c, w, (PlayerListHudAcc) this)); if (Mods.tab.active()) ci.cancel(); } }
}
