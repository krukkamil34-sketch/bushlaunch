package pl.bushstar.client.mixin;
import net.minecraft.client.network.ClientPlayNetworkHandler;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(ClientPlayNetworkHandler.class) abstract class SendMixin {
    @Inject(method = "sendChatMessage(Ljava/lang/String;)V", at = @At("HEAD"), cancellable = true, require = 0)
    private void bush$cmd(String s, CallbackInfo ci) { if (!Mods.shorts.active()) return; String x = Mods.shorts.expand(s); if (x.startsWith("/") && !s.startsWith("/") && x.length() > 1) { ((ClientPlayNetworkHandler) (Object) this).sendChatCommand(x.substring(1)); ci.cancel(); } }
    @ModifyVariable(method = "sendChatMessage(Ljava/lang/String;)V", at = @At("HEAD"), argsOnly = true, require = 0)
    private String bush$text(String s) { return Mods.shorts.active() ? Mods.shorts.expand(s) : s; }
}
