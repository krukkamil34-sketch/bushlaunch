package pl.bushstar.client.mixin;
import net.minecraft.client.gui.hud.*;
import net.minecraft.network.message.MessageSignatureData;
import net.minecraft.text.Text;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(ChatHud.class) abstract class ChatMixin {
    @Inject(method = "addMessage(Lnet/minecraft/text/Text;Lnet/minecraft/network/message/MessageSignatureData;Lnet/minecraft/client/gui/hud/MessageIndicator;)V", at = @At("HEAD"), require = 0)
    private void bush$seen(Text t, MessageSignatureData s, MessageIndicator i, CallbackInfo ci) { if (Mods.autoGG.active()) Mods.autoGG.guard(() -> Mods.autoGG.chat(t, s != null)); }
    @ModifyVariable(method = "addMessage(Lnet/minecraft/text/Text;Lnet/minecraft/network/message/MessageSignatureData;Lnet/minecraft/client/gui/hud/MessageIndicator;)V", at = @At("HEAD"), argsOnly = true, require = 0)
    private Text bush$line(Text t) { if (!Mods.chat.active()) return t; Text[] r = {t}; Mods.chat.guard(() -> r[0] = Mods.chat.line(t)); return r[0]; }
    @Inject(method = "getWidth()I", at = @At("RETURN"), cancellable = true, require = 0) private void bush$w(CallbackInfoReturnable<Integer> r) { if (Mods.chat.active()) r.setReturnValue(Mods.chat.wide.i()); }
    @Inject(method = "getHeight()I", at = @At("RETURN"), cancellable = true, require = 0) private void bush$h(CallbackInfoReturnable<Integer> r) { if (Mods.chat.active()) r.setReturnValue(Mods.chat.tall.i()); }
    @Inject(method = "getChatScale()D", at = @At("RETURN"), cancellable = true, require = 0) private void bush$s(CallbackInfoReturnable<Double> r) { if (Mods.chat.active()) r.setReturnValue(Mods.chat.scale.v / 100); }
}
