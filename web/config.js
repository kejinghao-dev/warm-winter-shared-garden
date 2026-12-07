const path = require('path')

module.exports = {
  port: Number(process.env.PORT || 3000),
  dbPath: process.env.DB_PATH || path.join(__dirname, 'data', 'bloom.db'),
  publicBaseUrl: process.env.PUBLIC_BASE_URL || '',
  adminKey: process.env.ADMIN_KEY || 'bloom-admin-2026',
  dayMs: 86400000,
  revealDays: 3,
  energyMax: 100,
  revealEnergy: 80,
  completionBonus: 10,
  tasks: {
    water: { label: '浇水', energy: 5 },
    fertilizer: { label: '施肥', energy: 5 },
    sun: { label: '晒太阳', energy: 5 }
  },
  syncBonus: 10
}
