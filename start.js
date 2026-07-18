// Starts backend and frontend together
const { spawn, execSync } = require("child_process")
const path = require("path")

const root = __dirname
const backendDir  = path.join(root, "backend")
const frontendDir = path.join(root, "frontend")

// Kill anything on port 3000 (leftover from previous run)
console.log("[start] Freeing port 3000...")
try {
  execSync(
    'powershell -NoProfile -Command "'
    + '$p = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue;'
    + 'if ($p) { Stop-Process -Id $p.OwningProcess -Force }"',
    { shell: true, stdio: "pipe" }
  )
} catch (_) {}

// Small delay so the port is fully released
setTimeout(() => {

// Build backend so dist is always fresh
console.log("[start] Building backend...")
try {
  execSync("npm run build", { cwd: backendDir, stdio: "inherit", shell: true })
  console.log("[start] Backend built OK")
} catch (e) {
  console.error("[start] Backend build failed!")
  process.exit(1)
}

function run(name, color, cmd, cwd) {
  const proc = spawn(cmd, { cwd, stdio: "pipe", shell: true })
  const prefix = "\x1b[" + color + "m[" + name + "]\x1b[0m "
  proc.stdout.on("data", d => d.toString().split("\n").forEach(l => l.trim() && console.log(prefix + l)))
  proc.stderr.on("data", d => d.toString().split("\n").forEach(l => l.trim() && console.log(prefix + l)))
  proc.on("exit", code => { console.log(prefix + "exited with code " + code); process.exit(code != null ? code : 1) })
  return proc
}

run("backend",  "36", "node dist/index.js", backendDir)
run("frontend", "35", "npm run dev",        frontendDir)

process.on("SIGINT", () => process.exit(0))

}, 500)
