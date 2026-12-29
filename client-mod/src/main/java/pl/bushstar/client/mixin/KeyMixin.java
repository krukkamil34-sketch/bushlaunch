package pl.bushstar.client.mixin;
import net.minecraft.client.Keyboard;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(Keyboard.class) abstract class KeyMixin {
    private static boolean bush$game;
    @Inject(method = "onKey(JIIII)V", at = @At("HEAD"), require = 0)
    private void bush$before(long w, int k, int s, int a, int m, CallbackInfo ci) { bush$game = Bush.mc().currentScreen == null; }
    // po obsłudze gry: naciśnięcie, które zamknęło ekran, nie może od razu otworzyć go ponownie
    @Inject(method = "onKey(JIIII)V", at = @At("RETURN"), require = 0)
    private void bush$key(long w, int k, int s, int a, int m, CallbackInfo ci) { if (Bush.ready && w == Bush.mc().getWindow().getHandle() && (a == 0 || bush$game)) Bush.key(k, a); }
}
