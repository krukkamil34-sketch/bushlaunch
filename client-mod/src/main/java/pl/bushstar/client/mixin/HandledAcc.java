package pl.bushstar.client.mixin;
import net.minecraft.client.gui.screen.ingame.HandledScreen;
import net.minecraft.screen.ScreenHandler;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;
@Mixin(HandledScreen.class) public interface HandledAcc { @Accessor("x") int bush$x(); @Accessor("y") int bush$y(); @Accessor("backgroundHeight") int bush$height(); @Accessor("handler") ScreenHandler bush$handler(); }
