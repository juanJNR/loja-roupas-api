import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function criarAdmin() {
  try {
    const email = "admin@admin.com"
    const senha = "Admin@123"
    const nome = "Administrador"

    // Hash que já geramos: $2b$12$UKQ5CbCWe7891ji6WmVhGuP0JpQrbTeLThjV9GiYghsn6huEV6fNa
    const hash = bcrypt.hashSync(senha, 12)

    const admin = await prisma.admin.create({
      data: {
        nome,
        email,
        senha: hash
      }
    })

    console.log('✅ Admin criado com sucesso!')
    console.log('📧 Email:', email)
    console.log('🔑 Senha:', senha)
    console.log('👤 ID:', admin.id)
    
  } catch (error: any) {
    if (error.code === 'P2002') {
      console.log('⚠️  Admin já existe!')
      console.log('📧 Email: admin@admin.com')
      console.log('🔑 Senha: Admin@123')
    } else {
      console.error('❌ Erro:', error.message)
    }
  } finally {
    await prisma.$disconnect()
  }
}

criarAdmin()
