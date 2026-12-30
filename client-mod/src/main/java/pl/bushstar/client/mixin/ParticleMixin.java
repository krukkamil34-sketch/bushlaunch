package pl.bushstar.client.mixin;
import net.minecraft.client.particle.*;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(ParticleManager.class) abstract class ParticleMixin {
    @Inject(method = "addParticle(Lnet/minecraft/client/particle/Particle;)V", at = @At("HEAD"), cancellable = true, require = 0) private void bush$less(Particle p, CallbackInfo ci) { if (Mods.particles.active() && Mods.particles.skip()) ci.cancel(); }
}
