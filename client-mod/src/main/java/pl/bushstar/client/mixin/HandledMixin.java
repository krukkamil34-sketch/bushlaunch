package pl.bushstar.client.mixin;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.ingame.HandledScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(HandledScreen.class) abstract class HandledMixin {
    @Inject(method = "render(Lnet/minecraft/client/gui/DrawContext;IIF)V", at = @At("TAIL"), require = 0)
    private void bush$over(DrawContext c, int mx, int my, float d, CallbackInfo ci) { if (!Mods.inv.active()) return; HandledAcc a = (HandledAcc) this; Mods.inv.guard(() -> Mods.inv.over(c, a.bush$x(), a.bush$y(), a.bush$height(), a.bush$handler())); }
}
