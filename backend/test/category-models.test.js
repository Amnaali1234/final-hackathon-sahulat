const assert = require('node:assert/strict')
const { test } = require('node:test')
const Category = require('../models/Category')
const Service = require('../models/Service')

test('categories support custom validated slugs and service category names', async () => {
  const category = new Category({ name: 'Pet Care', slug: 'pet-care' })
  const service = new Service({
    name: 'Dog Walking',
    slug: 'dog-walking',
    category: category.name,
    description: 'A neighborhood dog-walking service.',
    basePrice: 500,
  })

  await category.validate()
  await service.validate()
  assert.equal(service.category, 'Pet Care')
})

test('category slugs reject unsafe URL formats', async () => {
  const category = new Category({ name: 'Pet Care', slug: '../pet-care' })
  await assert.rejects(category.validate(), /slug/)
})
