const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const marcas = [
  'Zara',
  'Amaro',
  'Farm Rio',
  'Le Lis Blanc',
  'Riachuelo',
  'Under Armour',
  'Fila',
  'Lupo Sport',
  'Nike DryFit',
  'Asics',
  'Levis',
  'The North Face',
  'Columbia',
  'Rock & Soda',
  'Gap',
  'Everlast',
  'Aramis',
  'Calvin Klein',
  'Dudalina',
  'Hugo Boss',
  'VR Collezioni'
]

async function inserirMarcas() {
  let total = 0
  for (const nome of marcas) {
    try {
      await prisma.marca.create({ data: { nome } })
      console.log('✅', nome)
      total++
    } catch (e) {
      console.log('⚠️', nome, '(já existe)')
    }
  }
  console.log('\n📦 Total cadastrado:', total, 'marcas')
  await prisma.$disconnect()
}

inserirMarcas()
