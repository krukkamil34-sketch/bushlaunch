package pl.bushstar.client.mixin;
import net.minecraft.entity.LivingEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(LivingEntity.class) abstract class SwingMixin {
    @Inject(method = "getHandSwingDuration()I", at = @At("RETURN"), cancellable = true, require = 0) private void bush$swing(CallbackInfoReturnable<Integer> r) { if (Bush.ready && Mods.hand.active() && (Object) this == Bush.mc().player) r.setReturnValue(Math.max(2, Math.round(r.getReturnValueI() * Mods.hand.speed.f() / 100))); }
}
