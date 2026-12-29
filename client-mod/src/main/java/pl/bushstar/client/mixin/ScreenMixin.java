package pl.bushstar.client.mixin;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.ingame.HandledScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(Screen.class) abstract class ScreenMixin {
    @Inject(method = "renderInGameBackground(Lnet/minecraft/client/gui/DrawContext;)V", at = @At("HEAD"), cancellable = true, require = 0)
    private void bush$back(DrawContext c, CallbackInfo ci) { if (Mods.inv.active() && (Object) this instanceof HandledScreen s) { Mods.inv.guard(() -> Mods.inv.back(c, s.width, s.height)); ci.cancel(); } }
}
