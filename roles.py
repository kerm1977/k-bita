# roles.py — jerarquia de poder de Kabita. Una sola fuente de verdad.
# Pisos: fundador(3) > super ascendido(2) > administrador(1) > usuario(0).
# Anfitrion NO es rol: cualquier usuario puede tener estancias.

FUNDADORES = {'kenth1977@gmail.com', 'lthikingcr@gmail.com'}

# catalogo de privilegios asignables a administradores (botones on/off)
PRIVILEGIOS = (
    'contactos_agregar',
    'contactos_bloquear',
    'contactos_editar',
    'contactos_eliminar',
    'estancias_editar',
    'estancias_eliminar',
    'anuncios',
)

NOMBRES_ROL = {
    'super': 'superusuario',
    'admin': 'administrador',
    'user': 'usuario',
}


def es_fundador(usuario):
    return (usuario or '').lower() in FUNDADORES


def nivel(rol, usuario):
    """piso numerico del usuario — el fundador siempre por encima de todo."""
    if rol == 'super':
        return 3 if es_fundador(usuario) else 2
    if rol == 'admin':
        return 1
    return 0


def rol_db_para(rol_nuevo):
    return rol_nuevo if rol_nuevo in ('super', 'admin', 'user') else None


def puede_tocar(actor, actor_rol, objetivo, objetivo_rol):
    """regla anti-secuestro: fundadores intocables; ascendido jamas toca a
    otro super (ni fundador ni ascendido); admin no toca roles de nadie."""
    if es_fundador(objetivo):
        return False
    if es_fundador(actor):
        return True
    if actor_rol == 'super':
        return objetivo_rol != 'super'
    if actor_rol == 'admin':
        return objetivo_rol == 'user'
    return False


def puede_asignar(actor, actor_rol, rol_nuevo):
    """que roles puede poner cada quien."""
    if es_fundador(actor):
        return rol_nuevo in ('user', 'admin', 'super')
    if actor_rol == 'super':
        return rol_nuevo in ('user', 'admin')
    return False


def puede_eliminar(actor, actor_rol, objetivo, objetivo_rol):
    """eliminar la cuenta del todo — mas grave que degradar."""
    if es_fundador(objetivo):
        return False
    if es_fundador(actor):
        return True
    if actor_rol == 'super':
        return objetivo_rol in ('user', 'admin')
    return False


def privilegios_de(datos):
    try:
        import json
        d = json.loads(datos or '{}') if isinstance(datos, str) else (datos or {})
        return [p for p in d.get('privilegios', []) if p in PRIVILEGIOS]
    except Exception:
        return []


def tiene_privilegio(rol, usuario, datos, privilegio):
    """super tiene todo implicito; admin solo lo que le prendieron."""
    if rol == 'super':
        return True
    if rol == 'admin':
        return privilegio in privilegios_de(datos)
    return False


def rol_efectivo(usuario, rol_db):
    """el rol que manda de verdad — un fundador ES super siempre, aunque la base diga otra cosa"""
    if es_fundador(usuario):
        return 'super'
    return rol_db or 'user'
