import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function criarUsuarioTeste() {
  try {
    // Dados do usuário de teste
    const nome = "João Silva Teste"
    const email = "joao@teste.com"
    const senha = "Senha@123"
    const cidade = "São Paulo"

    // Gera o hash da senha
    const salt = bcrypt.genSaltSync(12)
    const hash = bcrypt.hashSync(senha, salt)

    // Cria o usuário
    const cliente = await prisma.cliente.create({
      data: {
        nome,
        email,
        senha: hash,
        cidade
      }
    })

    console.log('✅ Usuário de teste criado com sucesso!')
    console.log('📧 Email:', email)
    console.log('🔑 Senha:', senha)
    console.log('👤 ID:', cliente.id)
    
  } catch (error: any) {
    if (error.code === 'P2002') {
      console.log('⚠️  Este email já está cadastrado!')
      console.log('📧 Use: joao@teste.com')
      console.log('🔑 Senha: Senha@123')
    } else {
      console.error('❌ Erro ao criar usuário:', error)
    }
  } finally {
    await prisma.$disconnect()
  }
}

criarUsuarioTeste()
