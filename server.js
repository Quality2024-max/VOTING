require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('❌ .env me strong JWT_SECRET (16+ chars) set karo.');
  process.exit(1);
}
fs.mkdirSync(path.join(__dirname, 'public/uploads/symbols'), { recursive: true });
fs.mkdirSync(path.join(__dirname, 'storage/voter-photos'), { recursive: true });

require('./config/db').check();
const adminApp = require('./apps/adminApp');
const voterApp = require('./apps/voterApp');
const bloApp = require('./apps/bloApp');

if (process.env.SINGLE_PORT === 'true') {
  const root = express();
  root.set('trust proxy', 1);
  root.use('/admin', adminApp);
  root.use('/blo', bloApp);
  root.use('/', voterApp);
  const port = process.env.PORT || 3000;
  root.listen(port, () => {
    console.log(`🗳️  Voter portal : http://localhost:${port}`);
    console.log(`🛡️  Admin portal : http://localhost:${port}/admin`);
    console.log(`🧑‍💼 BLO portal   : http://localhost:${port}/blo`);
  });
} else {
  const ap = process.env.ADMIN_PORT || 3001;
  const vp = process.env.VOTER_PORT || 3002;
  const bp = process.env.BLO_PORT || 3003;
  adminApp.listen(ap, () => console.log(`🛡️  Admin portal : http://localhost:${ap}`));
  voterApp.listen(vp, () => console.log(`🗳️  Voter portal : http://localhost:${vp}`));
  bloApp.listen(bp, () => console.log(`🧑‍💼 BLO portal   : http://localhost:${bp}`));
}
