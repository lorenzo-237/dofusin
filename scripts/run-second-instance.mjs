// Launches a second, isolated copy of the already-built Tauri app so two
// accounts can be tested side by side (e.g. live WS notifications) — see
// the "deux instances" discussion. Reuses the existing debug binary rather
// than rebuilding, and points it at its own WebView2 profile folder
// (WEBVIEW2_USER_DATA_FOLDER) so its localStorage (session, characters...)
// never collides with the first instance's, which shares the default
// profile. Run `npm run tauri dev` first to build the binary and to have a
// Vite dev server for this instance to connect to.
import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const binaryName = process.platform === "win32" ? "app.exe" : "app"
const binaryPath = path.join(projectRoot, "src-tauri", "target", "debug", binaryName)

if (!existsSync(binaryPath)) {
  console.error(
    `Binaire introuvable : ${binaryPath}\nLance d'abord "npm run tauri dev" une fois pour le compiler.`
  )
  process.exit(1)
}

const profileDir = path.join(tmpdir(), "dofusin-instance-2")

console.log(`Lancement de la 2e instance avec un profil isolé : ${profileDir}`)

spawn(binaryPath, {
  stdio: "inherit",
  env: { ...process.env, WEBVIEW2_USER_DATA_FOLDER: profileDir },
})
