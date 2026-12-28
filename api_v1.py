# api publica v1 — ensamblador: los endpoints viven en modulos por dominio
# PROHIBIDO inflar este archivo — las rutas nuevas van en su modulo de dominio
from api_nucleo import api_v1
import api_mod1  # noqa: F401 — registra sus rutas
import api_mod2  # noqa: F401 — registra sus rutas
import api_mod3  # noqa: F401 — registra sus rutas
import api_mod4  # noqa: F401 — registra sus rutas
import api_mod5  # noqa: F401 — registra sus rutas
import api_mod6  # noqa: F401 — registra sus rutas
import api_mod7  # noqa: F401 — registra sus rutas
import api_mod8  # noqa: F401 — registra sus rutas
