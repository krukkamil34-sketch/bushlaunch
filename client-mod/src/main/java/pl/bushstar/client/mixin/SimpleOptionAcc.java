package pl.bushstar.client.mixin;
import net.minecraft.client.option.SimpleOption;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;
@Mixin(SimpleOption.class) public interface SimpleOptionAcc { @Accessor("value") void bush$value(Object v); }
