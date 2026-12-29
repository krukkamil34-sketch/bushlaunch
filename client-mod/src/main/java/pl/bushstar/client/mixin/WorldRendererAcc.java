package pl.bushstar.client.mixin;
import net.minecraft.client.render.WorldRenderer;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;
@Mixin(WorldRenderer.class) public interface WorldRendererAcc { @Accessor("renderedEntitiesCount") int bush$rendered(); }
