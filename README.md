# herdr-terminal-dock

Acopla terminales que **ya están corriendo** (de otras pestañas u otros espacios) a la derecha o debajo de tu área de trabajo en [Herdr](https://herdr.dev). Útil para ver, por ejemplo, la sesión del backend junto a la del frontend sin cambiar de pestaña.

- `alt-t` abre un diálogo con todas tus terminales (espacio, pestaña, carpeta y estado).
- **→ Right** las pone en una columna a la derecha de tus panes; si acoplas varias, se apilan.
- **↓ Below** las pone en una fila debajo; si acoplas varias, quedan una al lado de la otra.
- Cada terminal acoplada es una tarjeta con una **franja con su nombre** (el de su pestaña, así que un rename se refleja solo), el espacio, un punto con su estado de agente (trabajando, esperando, terminada, inactiva) y un **✕** para quitarla.
- **✕ Remove** (en el diálogo) o el ✕ de la franja la quitan del dock.

Son dos mods que van juntos:

| Mod | Qué hace |
|---|---|
| `terminal-dock` | el diálogo `alt-t`; edita tu layout con `layout.set` |
| `dock-label` | la franja con el nombre sobre cada terminal acoplada |

## Instalación

```sh
cp -R mods/terminal-dock mods/dock-label ~/.config/herdr-app/mods/
```

Agrega la tecla en `~/.config/herdr-app/keys.json`, dentro de `"global"`:

```json
"alt-t": "mod.open:terminal-dock"
```

Comprueba: `herdr-app check ~/.config/herdr-app/mods/terminal-dock` y lo mismo con `dock-label`.

## Qué modificar para que funcione en tu setup

1. **Necesitas un layout propio.** El mod cambia la estructura del layout con `layout.set`, y los layouts que trae Herdr (`main`, `terminals`, `win98`) son de solo lectura: rechazan el cambio y el mod avisa. Clona uno primero:
   ```sh
   herdr-app do layout.clone '{"name":"main","as":"my-layout"}'
   ```
2. **Estructura esperada del layout.** El mod busca el bloque `{ "content": { "tab": "active" } }` (los panes de la pestaña), su fila contenedora y la columna que contiene esa fila (en el layout `main`: `main` → `work-body` → `work`). La zona derecha se inserta junto al bloque de panes dentro de esa fila; la de abajo, debajo de esa fila dentro de la columna. Si tu layout se organiza distinto, ajusta la función `anchors()` en `mods/terminal-dock/main.js`.
3. **Tamaños.** La zona derecha usa `size: { weight: 1 }` (mitad del ancho, igual que los panes) y la de abajo `size: { px: 300 }`; la franja mide 28 px. Están en `put()` de `terminal-dock/main.js` y en el nodo `dock-label` que se genera ahí.
4. **Tecla.** `alt-t` es una elección propia; cámbiala en `keys.json` si choca con otra.
5. **Tamaño del diálogo.** `mods/terminal-dock/mod.json`, campo `overlay`.

## Limitaciones

- El dock pertenece al **layout entero**, no a una pestaña: la terminal acoplada se ve junto a cualquier pestaña que tengas abierta.
- La terminal sigue estando también en su pestaña original; las dos vistas muestran la misma sesión.
- Las terminales acopladas son bloques del layout, no panes normales: no se arrastran con el agarre de la parte superior ni se dividen como un pane.
- El mod escribe en tu layout (`layouts/<tu-layout>.json`). Haz una copia si quieres poder volver atrás; el botón ✕ quita lo acoplado.
- Probado en Windows. La zona de abajo no se probó visualmente.

## Cómo funciona

`terminal-dock` lee el layout con `layout()`, inserta bloques `{ "terminal": "<dirección>" }` y lo aplica con `layout.set`. Los contenedores `dock-right` y `dock-bottom` se crean cuando se acopla la primera terminal y se eliminan cuando quedan vacíos. Cada terminal va en una tarjeta: una columna con un bloque `dock-label` (28 px) y el bloque de terminal.

## Licencia

MIT, ver `LICENSE`.
