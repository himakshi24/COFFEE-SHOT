require('dotenv').config()

const mongoose = require('mongoose')
const MenuItem = require('../models/MenuItem')

const previousMocktailsImage = 'https://images.unsplash.com/photo-1513558161293-cdaf765edfd7?auto=format&fit=crop&w=900&q=85'
const previousMaggieImage = 'https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?auto=format&fit=crop&w=900&q=85'
const previousParathaImages = [
  'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1613292443284-8fe44f7ec841?auto=format&fit=crop&w=900&q=85',
]

const categoryImages = {
  Mocktails: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=900&q=85',
  Milkshakes: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=900&q=85',
  Soups: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85',
  Sandwiches: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=85',
  Momos: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=85',
  Burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85',
  Fries: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=85',
  Pizza: 'https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=900&q=85',
  Corns: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=900&q=85',
  Maggie: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=900&q=85',
  Pasta: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=85',
  Paratha: 'https://images.unsplash.com/photo-1613292443284-8d10ef9383fe?auto=format&fit=crop&w=900&q=85',
}

const menuSections = [
  {
    category: 'Mocktails',
    items: [['Mint Fresh', 100], ['Blue Curacao', 110], ['Mojito Special', 120], ['Mojito Mint', 120], ['Kala Khatta', 120], ['Peach Fizz', 130], ['Lemongrass Ginger', 140]],
  },
  {
    category: 'Milkshakes',
    sizes: ['Small', 'Full'],
    items: [['Strawberry', 40, 120], ['Pineapple', 40, 120], ['Blueberry', 60, 140], ['Butterscotch', 40, 120], ['Oreo', 50, 120], ['Kitkat', 50, 140], ['Kit-Oreo Mix', 60, 140]],
  },
  {
    category: 'Soups',
    items: [['Corn Soup', 70], ['Tomato Soup', 70], ['Veggie Soup', 90], ['Dumpling Soup', 110]],
  },
  {
    category: 'Sandwiches',
    items: [['Bread Jam', 60], ['Chocolate', 80], ['Desi Veg', 90], ['Tandoori', 90], ['Cheese Garlic Bread', 100], ['Cheese Corn', 110], ['Paneer Treat', 130], ['Cheese Grill', 140], ['Veggie Paneer Mix', 160], ['Extra Cheese', 20]],
  },
  {
    category: 'Momos',
    sizes: ['Half', 'Full'],
    items: [['Veg Steamed', 70, 100], ['Veg Fried', 80, 110], ['Paneer Steamed', 80, 120], ['Paneer Fried', 90, 140], ['Veg Kurkure', 90, 140], ['Paneer Kurkure', 100, 140], ['Extra Cheese', 10, 20]],
  },
  {
    category: 'Burger',
    items: [['Aloo Tikki', 80], ['Classic Veg', 90], ['Paneer Mix', 90], ['Cheese Special', 100], ['Extra Cheese', 20]],
  },
  {
    category: 'Fries',
    items: [['Salted', 100], ['Peri Peri', 120], ['Maggie Masala', 120], ['Tandoori', 150], ['Cheese Masala', 150], ['Masala', 150], ['Extra Cheese', 20]],
  },
  {
    category: 'Pizza',
    items: [['Classic Onion', 100], ['Royal Margherita', 100], ['Fresh Tomato', 100], ['Cheese Corn', 120], ['Veggie Corn Delight', 150], ['Paneer Special', 150], ['Veggie Loaded', 150], ['Veggie + Paneer', 180], ['Olive Delight', 180], ['Extra Cheese', 20]],
  },
  {
    category: 'Corns',
    items: [['Salted Corn', 50], ['Cheese Corn', 60], ['Masala Corn', 70], ['Corn Muttar Salted', 90], ['Extra Cheese', 20]],
  },
  {
    category: 'Maggie',
    items: [['Plain Maggie', 70], ['Cheese Plain Maggie', 80], ['Veggie Maggie', 90], ['Cheese Veggie Maggie', 100], ['Cheese Corn Maggie', 110], ['Paneer Mix Maggie', 120], ['Peri Peri Maggie', 120], ['Schezwan Maggie', 120], ['Veg Tadka Maggie', 120], ['Extra Cheese', 20]],
  },
  {
    category: 'Pasta',
    items: [['Classic Masala Red', 100], ['Cheesy Masala Red', 110], ['Loaded Veggie Red', 120], ['Chilli Paneer Red', 130], ['White Sauce Pasta', 180], ['Extra Cheese', 20]],
  },
  {
    category: 'Paratha',
    items: [['Aloo', 60], ['Veggie', 70], ['Paneer', 80], ['Veggie Paneer', 90], ['Extra Cheese', 20]],
  },
]

const menuItems = menuSections.flatMap(({ category, items, sizes }) => items.flatMap(([name, ...prices]) => {
  const variants = prices.length === 1
    ? [{ name, price: prices[0] }]
    : prices.map((price, index) => ({ name: `${name} (${sizes[index]})`, price }))

  return variants.map(({ name: itemName, price }) => ({
    name: itemName,
    category,
    description: `${itemName.replace(/ \((Small|Full|Half)\)$/, '')} from our ${category.toLowerCase()} menu.`,
    price,
    image: categoryImages[category],
    isAvailable: true,
    time: '15 min',
    rating: 4.5,
    recommended: ['Blue Curacao', 'Mojito Special', 'Peach Fizz', 'Strawberry (Small)', 'Kitkat (Full)'].includes(itemName),
    vegetarian: true,
    offer: 'deal-of-the-day',
    collection: 'new-to-you',
  }))
}))

const seedMenu = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not defined. Add it to backend/.env before seeding.')
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
  const result = await MenuItem.bulkWrite(menuItems.map((item) => ({
    updateOne: {
      filter: { name: item.name, category: item.category },
      update: { $setOnInsert: item },
      upsert: true,
    },
  })))
  const updatedMaggieImages = await MenuItem.updateMany(
    { category: 'Maggie', image: previousMaggieImage },
    { $set: { image: categoryImages.Maggie } }
  )
  const updatedMocktailsImages = await MenuItem.updateMany(
    { category: 'Mocktails', image: previousMocktailsImage },
    { $set: { image: categoryImages.Mocktails } }
  )
  const updatedParathaImages = await MenuItem.updateMany(
    { category: 'Paratha', image: { $in: previousParathaImages } },
    { $set: { image: categoryImages.Paratha } }
  )

  console.log(`Menu seed complete: ${result.upsertedCount} added, ${result.matchedCount} already present, ${updatedMocktailsImages.modifiedCount} Mocktails, ${updatedMaggieImages.modifiedCount} Maggie, and ${updatedParathaImages.modifiedCount} Paratha images updated.`)
}

seedMenu()
  .catch((error) => {
    console.error('Failed to seed menu:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
