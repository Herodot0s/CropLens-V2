# Foliar-Safe Color-Preserving Augmentations

Random color jitter can shift green leaf tissue to yellow or necrotic brown, corrupting chlorosis and necrosis diagnostic signals. We decided to enforce a strict zero hue-jitter policy ($\Delta \text{Hue} = 0.0$), relying solely on dihedral reflections, $90^\circ$ rotations, mild brightness/contrast scaling ($\pm 0.15$), and micro-cutout ($16\times16$ to $32\times32$ patches) while banning Mixup. This forces the model to attend to distributed pathological structures without distorting leaf pigment biochemistry.
