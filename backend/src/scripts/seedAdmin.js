// Script à lancer UNE fois : crée le compte administrateur
// (l'inscription publique donne toujours le rôle "user", par sécurité)
const dotenv = require('dotenv');
dotenv.config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/userModel');
const Profile = require('../models/profileModel');

(async () => {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('ADMIN_NAME, ADMIN_EMAIL et ADMIN_PASSWORD doivent être dans .env');
    }

    await connectDB(process.env.MONGODB_URI);

    const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
    if (existing) {
      console.log(`ℹ️ Le compte ${ADMIN_EMAIL} existe déjà (rôle : ${existing.role})`);
    } else {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, salt);
      const admin = await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: hashedPassword,
        role: 'admin'
      });
      await Profile.create({ user: admin._id });
      console.log(`✅ Compte admin créé : ${ADMIN_EMAIL}`);
    }
  } catch (err) {
    console.error('❌ Erreur :', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect(); // on ferme la connexion à la fin du script
  }
})();
