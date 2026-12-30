package pl.bushstar.client.mixin;
import net.minecraft.client.render.entity.EntityRenderer;
import net.minecraft.entity.Entity;
import net.minecraft.text.Text;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(EntityRenderer.class) abstract class TagMixin {
    @Inject(method = "getDisplayName(Lnet/minecraft/entity/Entity;)Lnet/minecraft/text/Text;", at = @At("RETURN"), cancellable = true, require = 0)
    private void bush$name(Entity e, CallbackInfoReturnable<Text> r) { if (Mods.tags.active()) Mods.tags.guard(() -> r.setReturnValue(Mods.tags.name(e, r.getReturnValue()))); }
}
