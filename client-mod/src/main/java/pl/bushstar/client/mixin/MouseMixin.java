package pl.bushstar.client.mixin;
import net.minecraft.client.Mouse;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(Mouse.class) abstract class MouseMixin {
    @Inject(method = "onMouseButton(JIII)V", at = @At("HEAD"), require = 0)
    private void bush$click(long w, int b, int a, int m, CallbackInfo ci) { if (!Bush.ready || w != Bush.mc().getWindow().getHandle()) return; if (a == 1 && b < 2 && Bush.mc().currentScreen == null) Mods.Cps.click(b); if (b > 1) Bush.key(1000 + b, a); }
    @Inject(method = "onMouseScroll(JDD)V", at = @At("HEAD"), cancellable = true, require = 0)
    private void bush$wheel(long w, double x, double y, CallbackInfo ci) { if (Bush.ready && w == Bush.mc().getWindow().getHandle() && y != 0 && Mods.zoom.scroll(y)) ci.cancel(); }
}
