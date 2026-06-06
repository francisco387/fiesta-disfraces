# 🎭 Mejor Disfraz — Guía de instalación completa

---

## PASO 1 · Crear proyecto en Firebase (gratis, 5 min)

1. Entrá a **https://firebase.google.com** e iniciá sesión con tu cuenta de Google
2. Clic en **"Ir a la consola"** → **"Crear proyecto"**
3. Nombre del proyecto: `mejor-disfraz` (o el que quieras) → Continuar → Crear
4. Una vez creado, hacé clic en el ícono **`</>`** (Web) para registrar tu app
5. Poné un nombre, tildá **"Firebase Hosting"** → Registrar app
6. **Copiá los valores de `firebaseConfig`** — los vas a necesitar en el paso 3

---

## PASO 2 · Activar servicios en Firebase

### Realtime Database (para los datos)
1. En el menú izquierdo → **Build → Realtime Database**
2. Clic en **"Crear base de datos"**
3. Elegí la región más cercana (ej: `us-central1`)
4. Elegí **"Iniciar en modo de prueba"** → Activar
5. Luego andá a la pestaña **"Reglas"** y pegá esto:

```json
{
  "rules": {
    "participants": { ".read": true, ".write": true },
    "votes":        { ".read": true, ".write": true },
    "announcement": { ".read": true, ".write": true }
  }
}
```

Hacé clic en **Publicar**.

### Storage (para las fotos)
1. En el menú izquierdo → **Build → Storage**
2. Clic en **"Comenzar"** → Modo de prueba → Siguiente → Listo
3. Andá a la pestaña **"Reglas"** y cambiá el `if false` por `if true`:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true;
    }
  }
}
```

Clic en **Publicar**.

---

## PASO 3 · Configurar el código

Abrí el archivo **`src/firebase.js`** y reemplazá los valores:

```js
const firebaseConfig = {
  apiKey:            "AIzaSy...",        // ← tu API key
  authDomain:        "mejor-disfraz.firebaseapp.com",
  databaseURL:       "https://mejor-disfraz-default-rtdb.firebaseio.com",
  projectId:         "mejor-disfraz",
  storageBucket:     "mejor-disfraz.appspot.com",
  messagingSenderId: "123456789",
  appId:             "1:123456789:web:abc123",
};
```

También podés cambiar la contraseña de admin en **`src/App.jsx`**:
```js
const ADMIN_PASSWORD = "miContraseñaSegura"; // línea 10
```

---

## PASO 4 · Correr localmente (para probar)

Necesitás tener **Node.js** instalado (https://nodejs.org).

```bash
# Entrá a la carpeta del proyecto
cd costume-party

# Instalá dependencias (solo la primera vez)
npm install

# Iniciá el servidor local
npm start
```

Se abre en **http://localhost:3000** — probalo antes de subirlo.

---

## PASO 5 · Publicar online con Vercel (gratis, 2 min)

1. Subí la carpeta del proyecto a **GitHub** (https://github.com → New repository)
   ```bash
   git init
   git add .
   git commit -m "Fiesta de disfraces"
   git push origin main
   ```

2. Andá a **https://vercel.com** → Iniciar sesión con GitHub
3. Clic en **"New Project"** → importá tu repositorio
4. Vercel detecta React automáticamente → clic en **Deploy**
5. En ~1 minuto tenés tu URL: **`https://tu-proyecto.vercel.app`**

¡Compartí esa URL con todos los invitados! 🎉

---

## PASO 6 · Alternativa más fácil con Firebase Hosting

Si ya tenés Firebase configurado, podés hostear ahí también:

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
npm run build
firebase deploy
```

---

## Cómo usar el panel de admin

1. Entrá a la app y hacé clic en **🔐 ADMIN**
2. Ingresá la contraseña (por defecto: `admin1234`)
3. Desde ahí podés:
   - Ver **todos los votos en tiempo real** (quién votó a quién)
   - **Anunciar el ganador** — se muestra un overlay a TODOS al mismo tiempo
   - **Eliminar participantes** si alguien se registró mal
   - **Resetear todo** para volver a empezar

---

## Estructura del proyecto

```
costume-party/
├── public/
│   └── index.html
├── src/
│   ├── App.jsx          ← toda la lógica y UI
│   ├── firebase.js      ← configuración de Firebase ← EDITÁ ESTO
│   └── index.js
├── package.json
└── database.rules.json  ← reglas de seguridad Firebase
```

---

## Preguntas frecuentes

**¿Cuánto cuesta Firebase?**
El plan Spark (gratuito) aguanta perfectamente para una fiesta — hasta 1GB de almacenamiento y 10GB/mes de transferencia.

**¿Y si la fiesta ya terminó, cómo borro los datos?**
Desde el admin podés hacer "Resetear todo", o entrás a la consola de Firebase y borrás los datos manualmente.

**¿Los votos son anónimos?**
No — en el panel de admin se ve quién votó a quién. Los participantes normales solo ven el ranking general.
