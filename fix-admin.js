// Run this once to fix/reset the admin account
// Usage: node fix-admin.js

const path = require('path')
const { DatabaseSync } = require('node:sqlite')
const bcrypt = require('./backend/node_modules/bcryptjs')

const DB_PATH = path.join(__dirname, 'backend/data/restaurant.db')

let db
try {
  db = new DatabaseSync(DB_PATH)
} catch (e) {
  console.error('Could not open database:', e.message)
  process.exit(1)
}

const hash = bcrypt.hashSync('admin123', 10)

// Check if admin exists
const admin = db.prepare("SELECT id, email FROM users WHERE role='admin' LIMIT 1").get()

if (admin) {
  db.prepare("UPDATE users SET password=?, email='admin@smartmenu.com' WHERE id=?").run(hash, admin.id)
  console.log('✅ Admin password reset to: admin123')
  console.log('   Email: admin@smartmenu.com')
} else {
  db.prepare("INSERT INTO users (email, password, role) VALUES ('admin@smartmenu.com', ?, 'admin')").run(hash)
  console.log('✅ Admin account created')
  console.log('   Email: admin@smartmenu.com')
  console.log('   Password: admin123')
}

db.close()
console.log('\nYou can now log in at: http://localhost:5173/admin')
