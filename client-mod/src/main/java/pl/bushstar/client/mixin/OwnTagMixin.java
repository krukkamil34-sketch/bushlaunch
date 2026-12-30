package pl.bushstar.client.mixin;
import net.minecraft.client.render.entity.LivingEntityRenderer;
import net.minecraft.entity.LivingEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(LivingEntityRenderer.class) abstract class OwnTagMixin {
    @Inject(method = "hasLabel(Lnet/minecraft/entity/LivingEntity;D)Z", at = @At("RETURN"), cancellable = true, require = 0)
    private void bush$own(LivingEntity e, double d, CallbackInfoReturnable<Boolean> r) { if (Mods.tags.active() && Mods.tags.own.v && e == Bush.mc().player && !Bush.mc().options.hudHidden && Bush.mc().currentScreen == null) r.setReturnValue(true); }
}
