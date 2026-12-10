require('dotenv').config()

const mongoose = require('mongoose')
const User = require('../models/User')

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required to configure the admin account.')
  }
  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before running this script.')
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })

  let user = await User.findOne({ email })
  if (!user) {
    user = new User({ email, name: 'CoffeeShot Admin' })
  }

  user.role = 'admin'
  user.password = password
  await user.save()

  const verifiedUser = await User.findOne({ email })
  if (!verifiedUser || verifiedUser.role !== 'admin' || !(await verifiedUser.comparePassword(password))) {
    throw new Error('Admin account verification failed.')
  }

  console.log('Admin account configured and verified.')
}

seedAdmin()
  .catch((error) => {
    console.error('Failed to configure admin account:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
