package pl.bushstar.client.mixin;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.SplashOverlay;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(SplashOverlay.class) abstract class SplashMixin {
    @Inject(method = "render(Lnet/minecraft/client/gui/DrawContext;IIF)V", at = @At("TAIL"), require = 0)
    private void bush$load(DrawContext c, int mx, int my, float d, CallbackInfo ci) { if (!Bush.ready || !Mods.mainMenu.active() || !Mods.mainMenu.load.v) return; SplashAcc a = (SplashAcc) this; if (!bush$bad) try { pl.bushstar.client.ui.Loading.draw(c, a.bush$progress(), a.bush$done()); } catch (Throwable t) { bush$bad = true; Bush.log("Ekran ladowania", t); } }
    /** Kłopot z ekranem ładowania nie może wyłączyć menu głównego. */ private static boolean bush$bad;
}
