package pl.bushstar.client.mixin;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(MinecraftClient.class) abstract class ClientMixin {
    @Inject(method = "tick()V", at = @At("TAIL"), require = 0) private void bush$tick(CallbackInfo ci) { Bush.tick(); }
    @Inject(method = "stop()V", at = @At("HEAD"), require = 0) private void bush$stop(CallbackInfo ci) { if (Bush.ready) Config.save(); }
    @ModifyVariable(method = "setScreen(Lnet/minecraft/client/gui/screen/Screen;)V", at = @At("HEAD"), argsOnly = true, require = 0)
    private Screen bush$screen(Screen s) { return Bush.ready && Mods.mainMenu.active() && s != null && s.getClass() == TitleScreen.class ? new pl.bushstar.client.ui.BushTitle() : s; }
}
