# seguridad — ensamblador delgado: el blueprint y helpers viven en seguridad_nucleo.py
# PROHIBIDO inflar este archivo — orden 2026-12-18
from seguridad_nucleo import (seg, con, hash_bcrypt, verificar, digitos, tel_local,
                              sembrar_superusuarios, usuario_actual, requiere_login, misma_persona)  # noqa: F401
import seguridad_mod1  # noqa: F401 — registra sus rutas
import seguridad_mod2  # noqa: F401 — registra sus rutas
